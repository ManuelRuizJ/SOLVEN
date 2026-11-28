from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class UsuarioIn(BaseModel):
    nombre: str = Field(min_length=2, max_length=100)
    correo: EmailStr
    # bcrypt solo usa los primeros 72 bytes
    contrasena: str = Field(min_length=8, max_length=72)


class UsuarioPublico(BaseModel):
    id: int
    nombre: str
    correo: EmailStr
    rol: str
    creado_en: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class CategoriaPublica(BaseModel):
    id: int
    nombre: str
    tipo: str


class GastoCategoria(BaseModel):
    categoria: str
    total: float


class DeudasPendientes(BaseModel):
    me_deben: float
    debo: float


class Metricas(BaseModel):
    mes: str
    ingresos: float
    gastos: float
    balance: float
    gastos_por_categoria: list[GastoCategoria]
    deudas: DeudasPendientes


class Insight(BaseModel):
    mes: str
    contenido: str
    meta_ahorro: float | None
    generado_en: datetime
