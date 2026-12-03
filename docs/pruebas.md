# Verificación del sistema

Pruebas de la API ejecutadas el 2 de diciembre con peticiones HTTP sobre el sistema completo en Docker con docker compose, entrando por el frontend en `http://localhost:3000/api`, igual que lo hace el navegador. La IA se probó en modo `gemini`.

**Resultado: 30 de 30 casos correctos.**

| # | Área | Caso | Esperado | Obtenido | |
|---|---|---|---|---|---|
| 1 | Salud | API y base de datos conectadas (`GET /api/health`) | 200 | 200 | |
| 2 | Autenticación | Registro de usuario nuevo | 201 | 201 | |
| 3 | Autenticación | Registro con correo ya registrado | 409 | 409 | |
| 4 | Autenticación | Registro con datos inválidos (correo sin `@`, contraseña corta) | 422 | 422 | |
| 5 | Autenticación | Login correcto devuelve el JWT | 200 | 200 | |
| 6 | Autenticación | Login con contraseña incorrecta | 401 | 401 | |
| 7 | Autenticación | `GET /api/auth/me` devuelve el usuario del token, sin la contraseña | 200 | 200 | |
| 8 | Seguridad | Ruta protegida sin token | 401 | 401 | |
| 9 | Seguridad | Ruta protegida con token inválido | 401 | 401 | |
| 10 | Categorías | Lista las 11 categorías del sistema | 200 | 200 | |
| 11 | IA | `/parse` "compré un café en $80" → gasto, $80, Comida | 200 | 200 | |
| 12 | IA | `/parse` "le presté 200 a Luis" → deuda, me deben, Luis | 200 | 200 | |
| 13 | IA | `/parse` con una frase que no es un movimiento de dinero | 422 | 422 | |
| 14 | IA | `/parse` con la frase vacía | 422 | 422 | |
| 15 | Movimientos | Guardar el movimiento que propuso la IA | 201 | 201 | |
| 16 | Movimientos | Guardar una deuda | 201 | 201 | |
| 17 | Movimientos | Monto igual a 0 | 422 | 422 | |
| 18 | Movimientos | Deuda sin dirección (debo / me deben) | 400 | 400 | |
| 19 | Movimientos | Categoría que no existe | 400 | 400 | |
| 20 | Movimientos | Listar los movimientos del mes (`?month=AAAA-MM`) | 200 | 200 | |
| 21 | Movimientos | Mes con formato inválido (`?month=noviembre`) | 422 | 422 | |
| 22 | Movimientos | Saldar una deuda | 200 | 200 | |
| 23 | Movimientos | Saldar una deuda ya saldada | 400 | 400 | |
| 24 | Movimientos | Saldar un movimiento que no es deuda | 400 | 400 | |
| 25 | Seguridad | Otro usuario intenta borrar un movimiento ajeno | 404 | 404 | |
| 26 | Seguridad | Otro usuario no ve los movimientos ajenos | 200, lista vacía | 200, lista vacía | |
| 27 | Métricas | Gastos $80 y balance −$80 en el mes probado | 200 | 200 | |
| 28 | Insights | Genera los consejos del mes | 200 | 200 | |
| 29 | Movimientos | Eliminar un movimiento propio | 204 | 204 | |
| 30 | Movimientos | Eliminar un movimiento que ya no existe | 404 | 404 | |

## Otras verificaciones

| Verificación | Resultado |
|---|---|
| Integración continua: GitHub Actions construye las imágenes de la API y del frontend en cada pull request y push a `develop` y `main` | Pipeline en verde |
| Las seis pantallas del frontend (`/`, `/login`, `/dashboard`, `/movimientos`, `/analisis`, `/categorias`) responden al abrirlas o recargarlas directamente | 200 |
| Despliegue en Render: `https://solven-frontend.onrender.com/api/health` responde a través del frontend | `{"status":"ok","database":"ok"}` |
| Respaldo de la IA: con un modelo de Gemini inválido, la interpretación de frases sigue respondiendo con el modo mock | |
| Meta de ahorro con balance negativo (error reportado al probar en producción y corregido con el hotfix `meta-ahorro`) | Septiembre −$283 → meta $200 |
| Datos de demo (`backend/datos_demo.py`): el mes actual reproduce el ejemplo del resumen ejecutivo | $2,200 de ingresos, $1,511 de gastos, $689 de balance |
