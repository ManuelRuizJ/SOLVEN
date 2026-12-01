from fastapi import APIRouter, HTTPException, status
from sqlmodel import or_, select

from app.database import SessionDep
from app.dependencies import UsuarioActual
from app.models import Categoria
from app.schemas import FraseIn, MovimientoInterpretado
from app.services.ia import FraseNoEntendida, interpretar_frase

router = APIRouter(prefix="/transactions", tags=["Transacciones"])


@router.post("/parse", response_model=MovimientoInterpretado)
def interpretar(datos: FraseIn, usuario: UsuarioActual, session: SessionDep):
    categorias = session.exec(
        select(Categoria).where(
            or_(Categoria.usuario_id == None, Categoria.usuario_id == usuario.id)
        )
    ).all()
    try:
        return interpretar_frase(datos.texto, categorias)
    except FraseNoEntendida as error:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=str(error))
