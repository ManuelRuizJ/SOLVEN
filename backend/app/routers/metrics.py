from fastapi import APIRouter

from app.database import SessionDep
from app.dependencies import Mes, UsuarioActual
from app.schemas import Metricas
from app.services.metricas import calcular_metricas

router = APIRouter(prefix="/metrics", tags=["Métricas"])


@router.get("", response_model=Metricas)
def obtener_metricas(month: Mes, usuario: UsuarioActual, session: SessionDep):
    return calcular_metricas(session, usuario.id, month)
