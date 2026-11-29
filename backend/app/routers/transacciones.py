from fastapi import APIRouter, HTTPException, status

from datetime import date, datetime
from sqlmodel import select

from app.database import SessionDep
from app.dependencies import UsuarioActual
from app.models import Movimiento
from app.schemas import TransaccionIn

ruta = APIRouter(prefix="/transactions", tags=["Transacciones"])

@ruta.post("/", status_code=status.HTTP_201_CREATED)
def nueva_transaccion(transaccion: TransaccionIn, usuario: UsuarioActual, session: SessionDep):
    if transaccion.tipo == "deuda" and transaccion.direccion_deuda is None:
        raise HTTPException(
            status_code=400,
            detail="A quien le debes"
        )

    if transaccion.tipo != "deuda" and transaccion.direccion_deuda is not None:
        raise HTTPException(
            status_code=400,
            detail="Solo es para deudas"
        )
        
    nuevo_mov = Movimiento(
            usuario_id=usuario.id,
            tipo=transaccion.tipo,
            monto=transaccion.monto,
            descripcion=transaccion.descripcion,
            categoria_id=transaccion.categoria_id,
            direccion_deuda=transaccion.direccion_deuda,
            contraparte=transaccion.contraparte,
            fecha=transaccion.fecha)
    session.add(nuevo_mov)
    session.commit()
        
    return {"message": "Transacción creada exitosamente", "transaction_id": nuevo_mov.id}

@ruta.get("/")
def todas_transacciones(
    mes:str,
    user: UsuarioActual,
    session: SessionDep):
    try: start = datetime.strptime(mes, "%Y-%m").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Fecha invalida"
        )
        
    if start.month == 12:
        end = date(start.year + 1, 1, 1)
    else:
        end = date(start.year, start.month + 1, 1)
        
    movimientos = select(Movimiento).where(
        Movimiento.usuario_id == user.id,
        Movimiento.fecha >= start,
        Movimiento.fecha < end
    )
    
    movimientos = session.exec(movimientos).all()
    return movimientos