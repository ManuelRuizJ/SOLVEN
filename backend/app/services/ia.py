import re
from datetime import date, timedelta

from app.models import Categoria

PALABRAS_DEBO = ("me prestó", "me presto", "le debo", "les debo", "debo")
PALABRAS_ME_DEBEN = ("le presté", "le preste", "les presté", "les preste", "presté", "preste", "me debe", "me deben")
PALABRAS_INGRESO = (
    "me pagaron", "me depositaron", "cobré", "cobre", "gané", "gane", "recibí", "recibi",
    "beca", "sueldo", "quincena", "mesada", "me dieron", "me mandaron",
)

PALABRAS_CATEGORIA = {
    "Comida": ("café", "cafe", "comida", "comí", "comi", "desayuno", "cena", "tacos", "pizza", "súper", "super", "restaurante", "antojo"),
    "Transporte": ("uber", "didi", "camión", "camion", "taxi", "gasolina", "pasaje", "metro", "transporte"),
    "Escuela": ("libro", "copias", "colegiatura", "útiles", "utiles", "escuela", "curso", "impresiones"),
    "Entretenimiento": ("cine", "netflix", "spotify", "fiesta", "videojuego", "concierto", "bar"),
    "Salud": ("farmacia", "medicina", "doctor", "consulta", "gym", "gimnasio"),
    "Servicios": ("internet", "luz", "agua", "renta", "teléfono", "telefono", "celular", "recarga"),
    "Beca": ("beca",),
    "Trabajo": ("me pagaron", "sueldo", "quincena", "trabajo", "freelance"),
    "Mesada": ("mesada", "mis papás", "mis papas", "mi mamá", "mi mama", "mi papá", "mi papa"),
}


class FraseNoEntendida(ValueError):
    pass


def contiene(texto: str, palabras: tuple[str, ...]) -> bool:
    return any(re.search(rf"\b{re.escape(palabra)}\b", texto) for palabra in palabras)


def interpretar_frase(texto: str, categorias: list[Categoria]) -> dict:
    return interpretar_frase_mock(texto, categorias)


def interpretar_frase_mock(texto: str, categorias: list[Categoria]) -> dict:
    minusculas = texto.lower()

    numero = re.search(r"(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?", texto)
    if numero is None:
        raise FraseNoEntendida("No encontré un monto en la frase")
    enteros, decimales = numero.groups()
    monto = float(enteros.replace(",", "") + (f".{decimales}" if decimales else ""))
    if monto <= 0:
        raise FraseNoEntendida("El monto debe ser mayor a 0")

    direccion_deuda = None
    if contiene(minusculas, PALABRAS_DEBO):
        tipo, direccion_deuda = "deuda", "debo"
    elif contiene(minusculas, PALABRAS_ME_DEBEN):
        tipo, direccion_deuda = "deuda", "me_deben"
    elif contiene(minusculas, PALABRAS_INGRESO):
        tipo = "ingreso"
    else:
        tipo = "gasto"

    contraparte = None
    if tipo == "deuda":
        nombre = re.search(r"\b(?:a|de|con)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)", texto)
        contraparte = nombre.group(1) if nombre else None

    categoria_id = None
    if tipo != "deuda":
        por_nombre = {c.nombre: c.id for c in categorias if c.tipo == tipo}
        nombre_categoria = next(
            (
                nombre
                for nombre, palabras in PALABRAS_CATEGORIA.items()
                if nombre in por_nombre and contiene(minusculas, palabras)
            ),
            "Otros ingresos" if tipo == "ingreso" else "Otros gastos",
        )
        categoria_id = por_nombre.get(nombre_categoria)

    fecha = date.today()
    if contiene(minusculas, ("antier", "anteayer")):
        fecha -= timedelta(days=2)
    elif contiene(minusculas, ("ayer",)):
        fecha -= timedelta(days=1)

    return {
        "tipo": tipo,
        "monto": monto,
        "descripcion": texto.strip()[:255],
        "contraparte": contraparte,
        "direccion_deuda": direccion_deuda,
        "categoria_id": categoria_id,
        "fecha": fecha,
        "texto_original": texto,
    }


def generar_consejos(metricas: dict) -> dict:
    return generar_consejos_mock(metricas)


def generar_consejos_mock(metricas: dict) -> dict:
    mes = metricas["mes"]
    ingresos = metricas["ingresos"]
    gastos = metricas["gastos"]
    balance = metricas["balance"]
    deudas = metricas["deudas"]

    if ingresos == 0 and gastos == 0:
        return {
            "contenido": f"No hay ingresos ni gastos registrados en {mes}. Registra tus movimientos para recibir consejos.",
            "meta_ahorro": None,
        }

    consejos = []
    if ingresos > 0:
        consejos.append(f"En {mes} gastaste el {gastos / ingresos:.0%} de lo que ingresaste.")
    else:
        consejos.append(f"En {mes} registraste ${gastos:,.2f} en gastos y ningún ingreso.")

    if metricas["gastos_por_categoria"]:
        mayor = metricas["gastos_por_categoria"][0]
        porcentaje = mayor["total"] / gastos if gastos else 0
        consejos.append(
            f"Tu mayor gasto fue {mayor['categoria']} con ${mayor['total']:,.2f} ({porcentaje:.0%} del total); "
            "revisa si puedes reducirlo."
        )

    if balance < 0:
        consejos.append(f"Gastaste ${-balance:,.2f} más de lo que ingresaste; evita compras no esenciales el próximo mes.")
    else:
        consejos.append(f"Te sobraron ${balance:,.2f}; aparta una parte antes de gastarla.")

    if deudas["debo"] > 0:
        consejos.append(f"Tienes ${deudas['debo']:,.2f} en deudas pendientes; prioriza pagarlas.")
    if deudas["me_deben"] > 0:
        consejos.append(f"Te deben ${deudas['me_deben']:,.2f}; recuerda cobrarlo.")

    meta_ahorro = round(min(ingresos * 0.10, max(balance, 0)), 2) if ingresos > 0 else None

    return {"contenido": " ".join(consejos), "meta_ahorro": meta_ahorro}
