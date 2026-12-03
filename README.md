# SOLVEN

# Resumen del proyecto SOLVEN

**SOLVEN** es una plataforma web orientada a la gestión, administración y análisis de finanzas personales. Su objetivo es ofrecer a los usuarios una herramienta que les permita registrar ingresos, gastos, cuentas bancarias, tarjetas de crédito, deudas y presupuestos, así como visualizar su comportamiento financiero mediante indicadores, reportes y recomendaciones personalizadas.

El desarrollo del proyecto se fundamenta en la importancia de las **interfaces de programación de aplicaciones (APIs)** como mecanismos de comunicación e integración entre los diferentes componentes de un sistema. A través de una API REST desarrollada con **FastAPI**, el frontend construido con **React** puede comunicarse con el backend, solicitar información, registrar movimientos financieros y consultar resultados de análisis de manera estructurada y segura.

La conexión entre estos componentes permite establecer una arquitectura organizada en la que cada tecnología cumple una función específica. **PostgreSQL** se encarga del almacenamiento y administración de la información; el backend procesa las solicitudes, aplica las reglas de negocio y realiza los cálculos financieros; mientras que el frontend presenta los datos mediante una interfaz intuitiva y accesible.

Asimismo, el proyecto contempla la integración de una API externa de inteligencia artificial, cuya función será interpretar los indicadores financieros previamente calculados por el sistema y generar explicaciones, observaciones y recomendaciones personalizadas. Esto demuestra cómo las APIs facilitan la incorporación de servicios externos y amplían las capacidades de una aplicación sin necesidad de desarrollar todas sus funcionalidades desde cero.

En este sentido, SOLVEN busca demostrar la relevancia de la creación de  APIs para lograr la interoperabilidad, modularidad, escalabilidad e integración de tecnologías dentro de un proyecto de software. La comunicación eficiente entre el frontend, backend, base de datos y servicios externos permite construir una solución integral, donde los datos no solamente se almacenan, sino que se procesan y transforman en información útil para apoyar la toma de decisiones financieras.

## Integrantes

| Nombre | GitHub |
|---|---|
| Jesús Manuel Ruiz Fuentes | [@ManuelRuizJ](https://github.com/ManuelRuizJ) |
| Antonio Vázquez | [@antoniovazquezm](https://github.com/antoniovazquezm) |
| Sebastián Eugenio Reyes | [@user1228-szp](https://github.com/user1228-szp) |

## Tecnologías

- **Backend:** Python 3.14, FastAPI, SQLModel, Pydantic Settings
- **Base de datos:** PostgreSQL 18
- **Seguridad:** JWT (PyJWT) y hash de contraseñas con bcrypt (pwdlib)
- **Inteligencia artificial:** Google Gemini (`google-genai`), con un modo `mock` para desarrollo
- **Frontend:** React + Vite, Mantine y Recharts, servido con nginx
- **Contenedores y despliegue:** Docker, Docker Compose, GitHub Actions (CI) y Render (CD)

## Estructura del repositorio

```
solven/
├── .github/workflows/ci.yml   # CI: construye las imágenes de Docker en cada PR y push
├── docs/                      # Resumen ejecutivo, diagramas ER y de arquitectura, pruebas y bitácora
├── backend/                   # API REST con FastAPI + SQLModel + PostgreSQL (incluye su Dockerfile)
├── frontend/                  # Interfaz con React (Vite) y nginx (incluye su Dockerfile)
└── compose.yaml               # Base de datos, API y frontend en Docker
```

## Documentación

- [Resumen ejecutivo](docs/SOLVEN_Resumen_Ejecutivo.docx)
- Diagrama entidad-relación: [imagen](docs/diagrama-er.png) · [fuente draw.io](docs/diagrama-er.drawio)
- [Diagrama de arquitectura](docs/diagrama-arquitectura.jpg)
- [Bitácora del equipo y declaración de uso de IA](docs/BITACORA.md)
- [Verificación del sistema (pruebas)](docs/pruebas.md)

## Instalación

Requisitos:

- [Git](https://git-scm.com/downloads)
- [Python 3.12 o superior](https://www.python.org/downloads/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) 
- [Node.js 20 o superior](https://nodejs.org/) para el frontend

Clonar el repositorio y cambiarse a `develop`:

```bash
git clone https://github.com/ManuelRuizJ/SOLVEN.git
cd SOLVEN
git ccheckout develop
```

## Variables de entorno

Se definen en `backend/.env`, que nunca se sube al repositorio. La plantilla está en [`backend/.env.example`](backend/.env.example).

| Variable | Descripción | Ejemplo |
|---|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL | `postgresql+psycopg://solven:solven@localhost:5432/solven` |
| `SQL_ECHO` | Muestra en consola las consultas SQL | `false` |
| `JWT_SECRET_KEY` | Clave para firmar los tokens | `python -c "import secrets; print(secrets.token_hex(32))"` |
| `JWT_ALGORITHM` | Algoritmo de firma del JWT | `HS256` |
| `JWT_EXPIRE_MINUTES` | Minutos de vigencia del token | `60` |
| `CORS_ORIGINS` | Orígenes permitidos del frontend, separados por comas | `http://localhost:5173` |
| `IA_MODO` | `mock` para respuestas simuladas o `gemini` para usar la API real | `mock` |
| `GEMINI_API_KEY` | Clave de la API de Gemini (solo con `IA_MODO=gemini`), se crea en https://aistudio.google.com | |
| `GEMINI_MODEL` | Modelo de Gemini a usar | `gemini-3.5-flash-lite` |

## Cómo ejecutarlo con Docker

1. Crear el archivo de variables del backend y llenar `JWT_SECRET_KEY` (y `GEMINI_API_KEY` si se usa `IA_MODO=gemini`):
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Levantar los tres servicios:
   ```bash
   docker compose up -d --build
   ```
3. Abrir la aplicación:

| Servicio | Dirección |
|---|---|
| Frontend | http://localhost:3000 |
| API (Swagger) | http://localhost:8001/docs |
| PostgreSQL | `localhost:5432` |

Dentro de Docker, nginx reenvía las peticiones `/api/` del frontend al servicio `api`, y la API se conecta a la base por el nombre del servicio `db`. Para apagar todo: `docker compose stop`.

## Cómo ejecutarlo en local son docker

Se usan tres terminales, una para cada parte. Todos los comandos parten de la carpeta `SOLVEN/`.

### 1. Base de datos (Docker)

Con Docker Desktop abierto, se levanta solo el servicio de la base:

```bash
docker compose up -d db
```

Esto descarga PostgreSQL 18 la primera vez y deja corriendo el contenedor `solven-db` en el puerto `5432`, con usuario, contraseña y base `solven`. Los datos se guardan en el volumen `solven-db`, así que no se pierden al apagarlo.

| Acción | Comando |
|---|---|
| Ver si está corriendo | `docker compose ps` (debe decir `healthy`) |
| Apagarlo | `docker compose stop` |
| Volver a encenderlo | `docker compose up -d` |
| Entrar a la base con SQL | `docker exec -it solven-db psql -U solven -d solven` |
| Borrar la base y empezar de cero | `docker compose down -v` |

### 2. Backend (FastAPI)

La primera vez:

```bash
cd backend
python -m venv venv
source venv/bin/activate          # En Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # En Windows: copy .env.example .env
```

En `backend/.env` hay que poner estos dos valores:

```env
DATABASE_URL=postgresql+psycopg://solven:solven@localhost:5432/solven
JWT_SECRET_KEY=
```

El valor de `JWT_SECRET_KEY` se genera con este comando:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Las siguientes veces:

```bash
cd backend
source venv/bin/activate          # En Windows: venv\Scripts\activate
fastapi dev app/main.py
```

La API queda en http://localhost:8000. La documentación interactiva está en http://localhost:8000/docs, y `GET /api/health` debe responder `{"status": "ok", "database": "ok"}`. Las tablas se crean solas al arrancar.

### 3. Frontend (React)

La primera vez:

```bash
cd frontend
npm install
cp .env.example .env              # En Windows: copy .env.example .env
```

Las siguientes veces:

```bash
cd frontend
npm run dev
```

La interfaz queda en http://localhost:5173.

### Problemas comunes

| Síntoma | Solución |
|---|---|
| `/api/health` responde 503 | La base no está encendida: `docker compose up -d` |
| `port 5432 is already allocated` | Otro PostgreSQL usa el puerto. En Linux: `sudo systemctl stop postgresql` |
| `fastapi: command not found` | Falta activar el entorno virtual: `source venv/bin/activate` |
| `ModuleNotFoundError` | Falta instalar dependencias: `pip install -r requirements.txt` |
| El frontend no se conecta a la API | Revisar que el backend esté corriendo y que `frontend/.env` tenga `VITE_API_URL=http://localhost:8000/api` |

### Usuario de prueba

| Correo | Contraseña |
|---|---|
| `admin@mail.com` | `admin1234` |

La base de datos empieza vacía, así que la primera vez hay que crear el usuario con `POST /api/auth/register` desde `/docs`:

```json
{ "nombre": "Admin", "correo": "admin@mail.com", "contrasena": "admin1234" }
```

Después, en `/docs`, se presiona **Authorize** y se escribe el correo en `username` y la contraseña en `password`. Con eso, Swagger manda el token en cada petición y `GET /api/auth/me` devuelve los datos del usuario.

### Endpoints disponibles

| Método | Ruta | Descripción | Requiere token |
|---|---|---|---|
| GET | `/api/health` | Verifica la conexión con la base de datos | No |
| POST | `/api/auth/register` | Registra un usuario (JSON: `nombre`, `correo`, `contrasena`) | No |
| POST | `/api/auth/login` | Inicia sesión (formulario: `username` = correo, `password`) y devuelve el JWT | No |
| GET | `/api/auth/me` | Devuelve el usuario del token | Sí |
| POST | `/api/transactions/parse` | Interpreta una frase con IA y devuelve el movimiento propuesto, sin guardarlo (JSON: `texto`) | Sí |
| POST | `/api/transactions` | Guarda el movimiento confirmado y lo devuelve | Sí |
| GET | `/api/transactions?month=AAAA-MM` | Lista los movimientos del mes, del más reciente al más antiguo | Sí |
| PATCH | `/api/transactions/{id}/settle` | Marca una deuda como saldada | Sí |
| DELETE | `/api/transactions/{id}` | Elimina un movimiento | Sí |
| GET | `/api/categories` | Categorías del sistema y del usuario | Sí |
| GET | `/api/metrics?month=AAAA-MM` | Ingresos, gastos, balance, gastos por categoría y deudas pendientes | Sí |
| GET | `/api/insights?month=AAAA-MM` | Consejos y meta de ahorro con IA (`&regenerar=true` para actualizar) | Sí |

## Estado del avance

- [x] Repositorio con git flow (`main`, `develop`, `feature/*`)
- [x] Resumen ejecutivo, diagrama ER y diagrama de arquitectura
- [x] Configuración por variables de entorno (`.env.example`)
- [x] Base de FastAPI conectada a PostgreSQL con SQLModel y endpoint `/api/health`
- [x] Modelos de datos (usuarios, categorías, movimientos, recomendaciones)
- [x] Registro e inicio de sesión con JWT
- [x] Registro de movimientos en lenguaje natural con Gemini, con modo mock de respaldo
- [x] Movimientos: guardar, listar por mes, saldar deudas y eliminar
- [x] Métricas e insights mensuales con meta de ahorro
- [x] Frontend en React conectado a todos los endpoints
- [x] Docker Compose con base de datos, API y frontend
- [x] CI con GitHub Actions y despliegue en Render
- [x] Script de datos de demo

## Despliegue

| Servicio | Enlace |
|---|---|
| **Aplicación** | **https://solven-frontend.onrender.com** |
| API (Swagger) | https://solven.onrender.com/docs |
| Estado de la API | https://solven.onrender.com/api/health |

- Desplegado en Render con tres servicios: PostgreSQL, la API (Docker, `backend/`) y el frontend (Docker, `frontend/`).
- **CI:** GitHub Actions (`.github/workflows/ci.yml`) construye las imágenes de la API y del frontend en cada pull request y push a `develop` y `main`.
- **CD:** Render despliega automáticamente cada cambio que llega a `main`.
- Los secretos (`JWT_SECRET_KEY`, `GEMINI_API_KEY`, `DATABASE_URL`) se configuran como variables de entorno en Render y nunca se suben al repositorio.
- El plan gratuito de Render apaga los servicios tras un rato sin uso: la primera visita puede tardar alrededor de un minuto en responder.
- Usuario de demostración: `demo@mail.com` / `demo1234`.
