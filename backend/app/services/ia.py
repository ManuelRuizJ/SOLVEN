import json
import logging
import re
from datetime import date, timedelta
from typing import Literal

from google import genai
from google.genai import types
from pydantic import BaseModel

from app.config import settings
from app.models import Categoria

logger = logging.getLogger(__name__)

PALABRAS_DEBO = ("me prestó", "me presto", "le debo", "les debo", "debo")
PALABRAS_ME_DEBEN = ("le presté", "le preste", "les presté", "les preste", "presté", "preste", "me debe", "me deben")
PALABRAS_INGRESO = (
    "me pagaron", "me depositaron", "cobré", "cobre", "gané", "gane", "recibí", "recibi",
    "beca", "sueldo", "quincena", "mesada", "me dieron", "me mandaron",
)

PALABRAS_CATEGORIA = {
    "Comida": ("café", "cafe", "comida", "comí", "comi", "desayuno", "cena", "tacos", "pizza", "súper", "super", "restaurante", "antojo"),
    "Transporte": ("uber", "didi", "camión", "camion", "taxi", "gasolina", "pasaje", "metro", "transporte"),
    "Escuela": ("libro", "copias", "colegiatura", "útiles", "utiles", "escuela", "curso", "impresiones"),
    "Entretenimiento": ("cine", "netflix", "spotify", "fiesta", "videojuego", "concierto", "bar"),
    "Salud": ("farmacia", "medicina", "doctor", "consulta", "gym", "gimnasio"),
    "Servicios": ("internet", "luz", "agua", "renta", "teléfono", "telefono", "celular", "recarga"),
    "Beca": ("beca",),
    "Trabajo": ("me pagaron", "sueldo", "quincena", "trabajo", "freelance"),
    "Mesada": ("mesada", "mis papás", "mis papas", "mi mamá", "mi mama", "mi papá", "mi papa"),
}


class FraseNoEntendida(ValueError):
    pass


def contiene(texto: str, palabras: tuple[str, ...]) -> bool:
    return any(re.search(rf"\b{re.escape(palabra)}\b", texto) for palabra in palabras)


class FraseGemini(BaseModel):
    entendida: bool
    tipo: Literal["ingreso", "gasto", "deuda"]
    monto: float
    descripcion: str
    contraparte: str | None
    direccion_deuda: Literal["me_deben", "debo"] | None
    categoria: str | None
    fecha: date


class ConsejosGemini(BaseModel):
    contenido: str
    meta_ahorro: float | None


def preguntar_a_gemini(prompt: str, esquema: type[BaseModel]) -> BaseModel:
    cliente = genai.Client(api_key=settings.gemini_api_key)
    respuesta = cliente.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=esquema,
            temperature=0.2,
        ),
    )
    return esquema.model_validate_json(respuesta.text)


def interpretar_frase(texto: str, categorias: list[Categoria]) -> dict:
    if settings.ia_modo == "gemini":
        try:
            return interpretar_frase_gemini(texto, categorias)
        except FraseNoEntendida:
            raise
        except Exception:
            logger.exception("Falló Gemini al interpretar la frase; se usa el modo mock")
    return interpretar_frase_mock(texto, categorias)


def interpretar_frase_gemini(texto: str, categorias: list[Categoria]) -> dict:
    gastos = ", ".join(c.nombre for c in categorias if c.tipo == "gasto")
    ingresos = ", ".join(c.nombre for c in categorias if c.tipo == "ingreso")
    prompt = f"""Eres el asistente de una app de finanzas personales para estudiantes en México.
Convierte la frase del usuario en un movimiento financiero.

Reglas:
- tipo: "ingreso" si recibió dinero, "gasto" si pagó o compró algo, "deuda" si prestó o le prestaron dinero.
- monto: número positivo en pesos, sin signos.
- descripcion: texto corto (máximo 60 caracteres) de qué fue el movimiento.
- contraparte: nombre de la persona involucrada en una deuda; null si no hay o no es deuda.
- direccion_deuda: "me_deben" si el usuario prestó, "debo" si le prestaron; null si no es deuda.
- categoria: si es gasto, una de [{gastos}]; si es ingreso, una de [{ingresos}]; null si es deuda.
- fecha: hoy es {date.today().isoformat()}; calcula la fecha si dice "ayer", "el lunes", etc. Si no dice, usa hoy.
- entendida: false si la frase no describe un movimiento de dinero o no tiene monto.

Frase: {json.dumps(texto, ensure_ascii=False)}"""

    resultado = preguntar_a_gemini(prompt, FraseGemini)
    if not resultado.entendida or resultado.monto <= 0:
        raise FraseNoEntendida("No pude entender la frase como un movimiento de dinero")

    es_deuda = resultado.tipo == "deuda"
    por_nombre = {c.nombre: c.id for c in categorias if c.tipo == resultado.tipo}
    return {
        "tipo": resultado.tipo,
        "monto": round(resultado.monto, 2),
        "descripcion": resultado.descripcion[:255],
        "contraparte": resultado.contraparte if es_deuda else None,
        "direccion_deuda": (resultado.direccion_deuda or "me_deben") if es_deuda else None,
        "categoria_id": None if es_deuda else por_nombre.get(resultado.categoria or ""),
        "fecha": resultado.fecha,
        "texto_original": texto,
    }


def interpretar_frase_mock(texto: str, categorias: list[Categoria]) -> dict:
    minusculas = texto.lower()

    numero = re.search(r"(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?", texto)
    if numero is None:
        raise FraseNoEntendida("No encontré un monto en la frase")
    enteros, decimales = numero.groups()
    monto = float(enteros.replace(",", "") + (f".{decimales}" if decimales else ""))
    if monto <= 0:
        raise FraseNoEntendida("El monto debe ser mayor a 0")

    direccion_deuda = None
    if contiene(minusculas, PALABRAS_DEBO):
        tipo, direccion_deuda = "deuda", "debo"
    elif contiene(minusculas, PALABRAS_ME_DEBEN):
        tipo, direccion_deuda = "deuda", "me_deben"
    elif contiene(minusculas, PALABRAS_INGRESO):
        tipo = "ingreso"
    else:
        tipo = "gasto"

    contraparte = None
    if tipo == "deuda":
        nombre = re.search(r"\b(?:a|de|con)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)", texto)
        contraparte = nombre.group(1) if nombre else None

    categoria_id = None
    if tipo != "deuda":
        por_nombre = {c.nombre: c.id for c in categorias if c.tipo == tipo}
        nombre_categoria = next(
            (
                nombre
                for nombre, palabras in PALABRAS_CATEGORIA.items()
                if nombre in por_nombre and contiene(minusculas, palabras)
            ),
            "Otros ingresos" if tipo == "ingreso" else "Otros gastos",
        )
        categoria_id = por_nombre.get(nombre_categoria)

    fecha = date.today()
    if contiene(minusculas, ("antier", "anteayer")):
        fecha -= timedelta(days=2)
    elif contiene(minusculas, ("ayer",)):
        fecha -= timedelta(days=1)

    return {
        "tipo": tipo,
        "monto": monto,
        "descripcion": texto.strip()[:255],
        "contraparte": contraparte,
        "direccion_deuda": direccion_deuda,
        "categoria_id": categoria_id,
        "fecha": fecha,
        "texto_original": texto,
    }


def generar_consejos(metricas: dict) -> dict:
    if settings.ia_modo == "gemini" and (metricas["ingresos"] or metricas["gastos"]):
        try:
            return generar_consejos_gemini(metricas)
        except Exception:
            logger.exception("Falló Gemini al generar consejos; se usa el modo mock")
    return generar_consejos_mock(metricas)


def generar_consejos_gemini(metricas: dict) -> dict:
    prompt = f"""Eres un asesor financiero para estudiantes universitarios en México.
Con estas métricas del mes {metricas["mes"]} (montos en pesos), escribe consejos para el estudiante.

Métricas: {json.dumps(metricas, ensure_ascii=False)}

Reglas:
- contenido: 3 a 5 oraciones en español, en segunda persona, concretas y basadas en los números.
  Menciona su mayor categoría de gasto y, si hay, sus deudas pendientes ("debo") y lo que le deben ("me_deben").
- meta_ahorro: monto realista en pesos para ahorrar el próximo mes. Si el balance es positivo, sin pasarlo.
  Si el balance es negativo, propón una meta pequeña y alcanzable (entre 5% y 10% de los ingresos)
  que se logre reduciendo su mayor categoría de gasto, y menciónala en el contenido.
  Solo null si no tuvo ingresos."""

    resultado = preguntar_a_gemini(prompt, ConsejosGemini)
    meta = round(resultado.meta_ahorro, 2) if resultado.meta_ahorro and resultado.meta_ahorro > 0 else None
    return {"contenido": resultado.contenido, "meta_ahorro": meta or meta_de_respaldo(metricas)}


def meta_de_respaldo(metricas: dict) -> float | None:
    ingresos = metricas["ingresos"]
    if ingresos <= 0:
        return None
    balance = metricas["balance"]
    base = balance * 0.75 if balance > 0 else ingresos * 0.05
    return float(max(50, round(base / 50) * 50))


def generar_consejos_mock(metricas: dict) -> dict:
    mes = metricas["mes"]
    ingresos = metricas["ingresos"]
    gastos = metricas["gastos"]
    balance = metricas["balance"]
    deudas = metricas["deudas"]

    if ingresos == 0 and gastos == 0:
        return {
            "contenido": f"No hay ingresos ni gastos registrados en {mes}. Registra tus movimientos para recibir consejos.",
            "meta_ahorro": None,
        }

    consejos = []
    if ingresos > 0:
        consejos.append(f"En {mes} gastaste el {gastos / ingresos:.0%} de lo que ingresaste.")
    else:
        consejos.append(f"En {mes} registraste ${gastos:,.2f} en gastos y ningún ingreso.")

    if metricas["gastos_por_categoria"]:
        mayor = metricas["gastos_por_categoria"][0]
        porcentaje = mayor["total"] / gastos if gastos else 0
        consejos.append(
            f"Tu mayor gasto fue {mayor['categoria']} con ${mayor['total']:,.2f} ({porcentaje:.0%} del total); "
            "revisa si puedes reducirlo."
        )

    if balance < 0:
        consejos.append(f"Gastaste ${-balance:,.2f} más de lo que ingresaste; evita compras no esenciales el próximo mes.")
    else:
        consejos.append(f"Te sobraron ${balance:,.2f}; aparta una parte antes de gastarla.")

    if deudas["debo"] > 0:
        consejos.append(f"Tienes ${deudas['debo']:,.2f} en deudas pendientes; prioriza pagarlas.")
    if deudas["me_deben"] > 0:
        consejos.append(f"Te deben ${deudas['me_deben']:,.2f}; recuerda cobrarlo.")

    meta_ahorro = meta_de_respaldo(metricas)

    return {"contenido": " ".join(consejos), "meta_ahorro": meta_ahorro}
