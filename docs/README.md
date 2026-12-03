# Documentación de SOLVEN

| Documento | Contenido |
|---|---|
| [SOLVEN_Resumen_Ejecutivo.docx](SOLVEN_Resumen_Ejecutivo.docx) | Resumen ejecutivo enviado a la Expo Ibero: problema, objetivo, metodología, endpoints y resultados esperados |
| [diagrama-arquitectura.jpg](diagrama-arquitectura.jpg) | Diagrama de arquitectura del sistema |
| [diagrama-er.png](diagrama-er.png) · [diagrama-er.drawio](diagrama-er.drawio) | Diagrama entidad-relación (imagen y fuente editable en draw.io) |
| [pruebas.md](pruebas.md) | Verificación del sistema: casos probados con su resultado |
| [BITACORA.md](BITACORA.md) | Actividades de cada integrante y declaración de uso de IA |

## Arquitectura

Arquitectura cliente-servidor de tres capas:

```
Navegador ──▶ Frontend (React + nginx) ──/api/──▶ API (FastAPI) ──▶ PostgreSQL
                                                       │
                                                       └──▶ Gemini (IA)
```

| Capa | Tecnología | Responsabilidad |
|---|---|---|
| Frontend | React, Vite, Mantine, Recharts, nginx | Interfaz del usuario. nginx sirve la aplicación y reenvía las peticiones `/api/` a la API |
| API | FastAPI, SQLModel, Pydantic | Validación de datos, autenticación con JWT, reglas de negocio y cálculo de métricas |
| Base de datos | PostgreSQL 18 | Usuarios, categorías, movimientos y recomendaciones. Montos en `NUMERIC(12,2)` |
| IA | Gemini (`google-genai`) | Interpreta frases en lenguaje natural y redacta consejos a partir de métricas agregadas. Si falla, se usa un modo de reglas (mock) |

## Modelo de datos

| Tabla | Descripción |
|---|---|
| `usuarios` | Cuenta del estudiante: nombre, correo único, contraseña cifrada con bcrypt y rol |
| `categorias` | Categorías de ingreso o gasto. `usuario_id` nulo significa categoría del sistema |
| `movimientos` | Ingresos, gastos y deudas, con monto, categoría, contraparte, dirección de la deuda, fecha y frase original |
| `recomendaciones` | Consejos y meta de ahorro generados por mes para cada usuario |

## API

La documentación interactiva de todos los endpoints está en `/docs` (Swagger), por ejemplo https://solven.onrender.com/docs. La tabla de endpoints está en el [README principal](../README.md#endpoints-disponibles).

## Seguridad

- Autenticación con JWT: todas las rutas, salvo `register`, `login` y `health`, requieren token.
- Contraseñas cifradas con bcrypt; nunca se devuelven en las respuestas.
- Cada usuario solo puede ver, saldar o eliminar sus propios movimientos (a lo ajeno se responde 404).
- Validación de entradas con Pydantic (montos mayores a 0, tipos permitidos, longitudes máximas, formato de mes).
- Secretos (`JWT_SECRET_KEY`, `GEMINI_API_KEY`, `DATABASE_URL`) en variables de entorno, fuera del repositorio.
- La clave de Gemini solo vive en el servidor, y a la IA solo se envían métricas agregadas, no el historial completo.

## Despliegue

- **Contenedores:** `backend/Dockerfile`, `frontend/Dockerfile` y `compose.yaml` levantan la base, la API y el frontend con un solo comando.
- **CI:** GitHub Actions construye las imágenes en cada pull request y push a `develop` y `main`.
- **CD:** Render despliega automáticamente lo que llega a `main`.
