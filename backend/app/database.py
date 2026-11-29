from typing import Annotated

from fastapi import Depends
from sqlmodel import Session, SQLModel, create_engine, select

from app.config import settings

engine = create_engine(settings.database_url, echo=settings.sql_echo)


def crear_tablas() -> None:
    from app import models
    SQLModel.metadata.create_all(engine)


CATEGORIAS_SISTEMA = [
    ("Comida", "gasto"),
    ("Transporte", "gasto"),
    ("Escuela", "gasto"),
    ("Entretenimiento", "gasto"),
    ("Salud", "gasto"),
    ("Servicios", "gasto"),
    ("Otros gastos", "gasto"),
    ("Beca", "ingreso"),
    ("Trabajo", "ingreso"),
    ("Mesada", "ingreso"),
    ("Otros ingresos", "ingreso"),
]


def crear_categorias_sistema() -> None:
    from app.models import Categoria

    with Session(engine) as session:
        existentes = set(
            session.exec(select(Categoria.nombre).where(Categoria.usuario_id == None)).all()
        )
        for nombre, tipo in CATEGORIAS_SISTEMA:
            if nombre not in existentes:
                session.add(Categoria(nombre=nombre, tipo=tipo))
        session.commit()


def get_session():
    with Session(engine) as session:
        yield session


SessionDep = Annotated[Session, Depends(get_session)]
