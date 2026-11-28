from typing import Annotated

from fastapi import APIRouter, Query

from app.database import SessionDep
from app.dependencies import UsuarioActual
from app.schemas import Metricas
from app.services.metricas import calcular_metricas

router = APIRouter(prefix="/metrics", tags=["Métricas"])

Mes = Annotated[str, Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$", examples=["2026-11"])]


@router.get("", response_model=Metricas)
def obtener_metricas(month: Mes, usuario: UsuarioActual, session: SessionDep):
    return calcular_metricas(session, usuario.id, month)
