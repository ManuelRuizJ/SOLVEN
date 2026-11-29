from datetime import date

from sqlmodel import Session, func, select

from app.models import Categoria, Movimiento


def rango_del_mes(mes: str) -> tuple[date, date]:
    anio, numero = map(int, mes.split("-"))
    inicio = date(anio, numero, 1)
    fin = date(anio + 1, 1, 1) if numero == 12 else date(anio, numero + 1, 1)
    return inicio, fin


def calcular_metricas(session: Session, usuario_id: int, mes: str) -> dict:
    inicio, fin = rango_del_mes(mes)
    del_mes = (
        Movimiento.usuario_id == usuario_id,
        Movimiento.fecha >= inicio,
        Movimiento.fecha < fin,
    )

    totales = dict(
        session.exec(
            select(Movimiento.tipo, func.sum(Movimiento.monto))
            .where(*del_mes, Movimiento.tipo.in_(["ingreso", "gasto"]))
            .group_by(Movimiento.tipo)
        ).all()
    )
    ingresos = float(totales.get("ingreso", 0))
    gastos = float(totales.get("gasto", 0))

    nombre_categoria = func.coalesce(Categoria.nombre, "Sin categoría")
    por_categoria = session.exec(
        select(nombre_categoria, func.sum(Movimiento.monto))
        .join(Categoria, Movimiento.categoria_id == Categoria.id, isouter=True)
        .where(*del_mes, Movimiento.tipo == "gasto")
        .group_by(nombre_categoria)
        .order_by(func.sum(Movimiento.monto).desc())
    ).all()

    deudas = dict(
        session.exec(
            select(Movimiento.direccion_deuda, func.sum(Movimiento.monto))
            .where(
                Movimiento.usuario_id == usuario_id,
                Movimiento.tipo == "deuda",
                Movimiento.saldada == False,
            )
            .group_by(Movimiento.direccion_deuda)
        ).all()
    )

    return {
        "mes": mes,
        "ingresos": ingresos,
        "gastos": gastos,
        "balance": ingresos - gastos,
        "gastos_por_categoria": [
            {"categoria": categoria, "total": float(total)} for categoria, total in por_categoria
        ],
        "deudas": {
            "me_deben": float(deudas.get("me_deben", 0)),
            "debo": float(deudas.get("debo", 0)),
        },
    }
