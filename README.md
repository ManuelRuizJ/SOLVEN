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
- **Base de datos:** PostgreSQL 18 con Docker Compose
- **Seguridad:** JWT (PyJWT) y hash de contraseñas con bcrypt (pwdlib)
- **Inteligencia artificial:** Google Gemini (`google-genai`), con un modo `mock` para desarrollo
- **Frontend:** React + Vite (pendiente)

## Estructura del repositorio

```
solven/
├── docs/          # Resumen ejecutivo, diagramas ER y de arquitectura, bitácora, reparto de tareas
├── backend/       # API REST con FastAPI + SQLModel + PostgreSQL
├── frontend/      # Interfaz con React (Vite)
└── compose.yaml   # PostgreSQL en Docker
```

## Documentación

- [Resumen ejecutivo](docs/SOLVEN_Resumen_Ejecutivo.docx)
- Diagrama entidad-relación: [imagen](docs/diagrama-er.png) · [fuente draw.io](docs/diagrama-er.drawio)
- [Diagrama de arquitectura](docs/diagrama-arquitectura.jpg)
- [Bitácora del equipo y declaración de uso de IA](docs/BITACORA.md)
- [Reparto de tareas](docs/TAREAS.md)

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

## Cómo ejecutarlo en local

Se usan tres terminales, una para cada parte. Todos los comandos parten de la carpeta `SOLVEN/`.

### 1. Base de datos (Docker)

Con Docker Desktop abierto:

```bash
docker compose up -d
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
- [ ] Registro de movimientos en lenguaje natural con Gemini
- [ ] Métricas e insights mensuales
- [ ] Frontend en React
- [ ] Docker Compose y despliegue

## Despliegue

Pendiente. El enlace se agregará cuando el proyecto esté desplegado.
