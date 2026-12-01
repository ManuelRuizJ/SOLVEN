from fastapi import APIRouter, HTTPException, status

from datetime import datetime, timezone
from sqlmodel import select

from app.database import SessionDep
from app.dependencies import Mes, UsuarioActual
from app.models import Categoria, Movimiento
from app.schemas import MovimientoPublico, TransaccionIn
from app.services.metricas import rango_del_mes

ruta = APIRouter(prefix="/transactions", tags=["Transacciones"])

@ruta.post("", response_model=MovimientoPublico, status_code=status.HTTP_201_CREATED)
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

    if transaccion.categoria_id is not None:
        categoria = session.get(Categoria, transaccion.categoria_id)
        if categoria is None or categoria.usuario_id not in (None, usuario.id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La categoría no existe"
            )
        
    nuevo_mov = Movimiento(
            usuario_id=usuario.id,
            tipo=transaccion.tipo,
            monto=transaccion.monto,
            descripcion=transaccion.descripcion,
            categoria_id=transaccion.categoria_id,
            direccion_deuda=transaccion.direccion_deuda,
            contraparte=transaccion.contraparte,
            fecha=transaccion.fecha,
            texto_original=transaccion.texto_original)
    session.add(nuevo_mov)
    session.commit()
    session.refresh(nuevo_mov)
        
    return nuevo_mov

@ruta.get("", response_model=list[MovimientoPublico])
def todas_transacciones(
    month: Mes,
    user: UsuarioActual,
    session: SessionDep):
    
    start, end = rango_del_mes(month)
        
    movimientos = select(Movimiento).where(
        Movimiento.usuario_id == user.id,
        Movimiento.fecha >= start,
        Movimiento.fecha < end
    ).order_by(Movimiento.fecha.desc(), Movimiento.id.desc())
    
    movimientos = session.exec(movimientos).all()
    return movimientos

@ruta.patch("/{movimiento_id}/settle", response_model=MovimientoPublico)
def pagado(
    movimiento_id: int,
    user: UsuarioActual,
    session: SessionDep
):
    movimiento = session.get(Movimiento, movimiento_id)
    
    if  movimiento is None or movimiento.usuario_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No existe el movimiento"
        )

    if movimiento.tipo != "deuda":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El movimiento no es una deuda"
        )
    
    if movimiento.saldada:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La deuda ya esta pagada"
        )
    
    movimiento.saldada = True
    movimiento.saldada_en = datetime.now(timezone.utc)
    
    session.add(movimiento)
    session.commit()
    session.refresh(movimiento)
    
    return movimiento
    
@ruta.delete("/{movimiento_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_movimiento(
    movimiento_id: int,
    user: UsuarioActual,
    session: SessionDep
):
    movimiento = session.get(Movimiento, movimiento_id)
    
    if  movimiento is None or movimiento.usuario_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No existe el movimiento"
        )
    
    session.delete(movimiento)
    session.commit()
