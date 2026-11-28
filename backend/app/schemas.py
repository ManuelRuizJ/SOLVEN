from datetime import date, datetime

from pydantic import BaseModel, EmailStr, Field

from decimal import Decimal
from typing import Literal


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

tipo_transaccion = Literal["ingreso", "gasto", "deuda"]

class TransaccionIn(BaseModel):
    tipo: tipo_transaccion
    monto: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    descripcion: str = Field(min_length=1, max_length=255)
    categoria_id: int | None = None
    contraparte: str | None = None
    direccion_deuda: Literal["me_deben", "debo"] | None = None
    fecha: date = Field(default_factory=date.today)
    
    