from fastapi import APIRouter
from sqlmodel import select

from app.database import SessionDep
from app.dependencies import Mes, UsuarioActual
from app.models import Recomendacion, ahora
from app.schemas import Insight
from app.services.ia import generar_consejos
from app.services.metricas import calcular_metricas

router = APIRouter(prefix="/insights", tags=["Insights"])


@router.get("", response_model=Insight)
def obtener_insights(
    month: Mes, usuario: UsuarioActual, session: SessionDep, regenerar: bool = False
):
    recomendacion = session.exec(
        select(Recomendacion).where(
            Recomendacion.usuario_id == usuario.id, Recomendacion.mes == month
        )
    ).first()
    if recomendacion and not regenerar:
        return recomendacion

    consejos = generar_consejos(calcular_metricas(session, usuario.id, month))

    if recomendacion is None:
        recomendacion = Recomendacion(usuario_id=usuario.id, mes=month, contenido="")
    recomendacion.contenido = consejos["contenido"]
    recomendacion.meta_ahorro = consejos["meta_ahorro"]
    recomendacion.generado_en = ahora()

    session.add(recomendacion)
    session.commit()
    session.refresh(recomendacion)
    return recomendacion
