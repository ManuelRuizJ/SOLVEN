from fastapi import APIRouter
from sqlmodel import or_, select

from app.database import SessionDep
from app.dependencies import UsuarioActual
from app.models import Categoria
from app.schemas import CategoriaPublica

router = APIRouter(prefix="/categories", tags=["Categorías"])


@router.get("", response_model=list[CategoriaPublica])
def listar_categorias(usuario: UsuarioActual, session: SessionDep):
    consulta = (
        select(Categoria)
        .where(or_(Categoria.usuario_id == None, Categoria.usuario_id == usuario.id))
        .order_by(Categoria.tipo, Categoria.id)
    )
    return session.exec(consulta).all()
