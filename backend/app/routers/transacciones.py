from fastapi import APIRouter, HTTPException, status

from datetime import date, datetime, timezone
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
    
    meses = {
        "enero": 1,
        "febrero": 2,
        "marzo": 3,
        "abril": 4,
        "mayo": 5,
        "junio": 6,
        "julio": 7,
        "agosto": 8,
        "septiembre": 9,
        "octubre": 10,
        "noviembre": 11,
        "diciembre": 12
    }
    mes = mes.strip().lower()
    
    if mes.isdigit():
        numero_mes = int(mes)
    
    else:
        numero_mes = meses.get(mes)
    
    if numero_mes is None or not (1 <= numero_mes <= 12):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Mes invalido"
        )
    
    year = datetime.now().year
    start = date(year, numero_mes, 1)
    
    if numero_mes == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, numero_mes + 1, 1)
        
    movimientos = select(Movimiento).where(
        Movimiento.usuario_id == user.id,
        Movimiento.fecha >= start,
        Movimiento.fecha < end
    ) 
    
    movimientos = session.exec(movimientos).all()
    return movimientos

@ruta.patch("*/{movimiento_id}/pagado")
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
    
    return {"message": "Deuda marcada como pagada exitosamente", 
            "movimiento": movimiento, 
            "saldada": movimiento.saldada, 
            "saldada_en": movimiento.saldada_en}
    
@ruta.delete("/{movimiento_id}")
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
    
    return {"message": "Movimiento eliminado"}
