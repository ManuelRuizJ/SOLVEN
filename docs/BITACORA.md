**Fecha:** 18 de noviembre de 2026  
**Equipo:** Jesus, Sebas y Antonio

---

## 1. REGISTRO DE ACTIVIDADES POR INTEGRANTE

### Antonio
* Configuración inicial del git flow en el repo de jesus y publicación de develop.
* Carga del resumen ejecutivo que mandé en la inscripción a la expo en la carpeta docs/
* Diseño del diagrama de arquitectura
* Creación del .gitignore del proyecto
* Estructura de la bitácora
* Creación de feature/frontend para trabajar independiente.
* Configuracion de las rutas y estructura de las carpetas del front
* Variables de entorno para la comunicación con el backend.
* Implementación del cliente HTTP y los servicios de autenticación.
* Implementación del contexto de autenticación mediante JWT para administrar la sesión del usuario
* Desarrollo del front con un diseño estilo Liquid Glass inspirado en mi ASE 3 para darle el toque moderno
* Desarrollo del login y conexión con el servicio de auth del backend
* Interfaz del registro y formularios
* Implementación de rutas protegidas y control de acceso a las páginas privadas.
* Integración de los cambios de develop en feature/frontend para realizar pruebas de comunicación con el backend
* Hice un entrono local con Docker, Postgre y FastAPI para probar los auth en el login
* Implementación del sidebar, navegacion entre módulos y logout
* Desarrollo de: cuentas, movimientos, categorías, presupuesto y análisis financiero (con Recharts para las gráficas de ingresos y gastos)
* conexión del dashboard con el endpoint de métricas para mostrar ingresos, gastos y balance.
* Conexión de analisis financiero con metricas y back
* Formulario para registro de ingreoss, gastos y deusas, con selector de categorías que obtiene datos del back.
* Creación del dockerfile y .dockignore para hacer el contenedor del front.
* Configuración de un proxy en Nginx para comunicar front y fastAPI.
* Más pruebas de autenticación y navegación, con comunicación con el back desde el contenedor.
* Conexiones de registro e hisotrial de movimientos con endpont del backend
* filtros de movimientos
* Formulario para revisar, modificar y confirmar movimientos del asistente antes de guardarlso.
* Integración de los utlimos cambos de develop con Docker Compoñse
* Validación de los ingreos, gastos y balance





## Jesus
* Creación del repo en GitHub y gestión de colaboradores (Antonio, Sebas (y el profe))
* Estructura inicial del proyecto: carpetas `docs/`, `backend/` y `frontend/` con su README
* Diagrama entidad-relación con las tablas usuarios, categorias, movimientos y recomendaciones (fuente `.drawio` y PNG)
* `requirements.txt` y `.env.example` del backend, sin secretos
* Base de FastAPI con configuración por variables de entorno (Pydantic Settings), CORS y endpoint `/api/health`
* Conexión a la base con SQLModel
* Modelos de datos en SQLModel según el diagrama ER, con relaciones y llaves foráneas
* Autenticación: registro (`/api/auth/register`), inicio de sesión con JWT (`/api/auth/login`), contraseñas cifradas con bcrypt y ruta protegida `/api/auth/me`
* Categorias del istema que se crean al arrancar y endpoint  `GET /api/categories`
* Cálculo de metricas mensuales (ingresos gastos, balance, gastos por ategorias y deudaspendientes) y endpoint `GET /api/metrics`
* Servicio de IA con Gemini para interpretar las frases y generar consejos, con modo mock omo respaldo si gemini falla
* Enpoint `GET /api/insights` que guarda los consejos y metas de ahorro del mes en la tabla `recomendaciones`
* Enpoint `POST /api/transactions/parse` que recibe un texto y lo interpreta con Gemini para generar movimientos de ingresos, gastos o deudas
* Ajuste de los enpoints de transacciones al contrato del resumen ejecutivo
* Resolucion de conflictos del pull request de Sebas y revision de los PR del equipo antes de integrarlos
* Dockerfile de la API e integración de la base de datos, la API y el frontend con Docker Compose
* Pipeline de CI con GitHub Actions que contruye las imagenes de docker en cada PR y push a `develop` y `main`
* Se hizo un fix en `meta-ahorro` para que e recomiende na meta de ahorro aunque l mes sea negativo * Script `datos_demo.py` que carga 6 meses de datos de prueba (más de 100 movimientos) con el usuario `demo@mail.com`
* README del proyecto: integrantes, tecnologías, instalación, variables de entorno, cómo correrlo en local y con Docker, endpoints y usuario de prueba



## Sebas
* Integración de endpoints
* Desarrollo del endpoint transactions
* Desarrollo del endpoint Post para la generación de una nueva transacción (movimiento) de acuerdo a los que creamos en clase
* Desarrollo del endpoint get para poder ver los movimientos que se realizaron en un mes en específico.
* Modificación del endpoint para que aceptara que se escribiera el mes
* Generación del patch para cambiar el status de la deuda haciendo la excepción en caso de que no sea una deuda
* Endpoint delete para eliminar una deuda
* Revisión de funcionamiento de endpoints con el resto del proyecto
* Generación de la base de datos


---

## 2. Declaración de IA

### Antonio
* **Herramientas utilizadas:** Gemini y Chat
* **Propósito del uso**
    *Claude la utilicé más que nada antes de mandar el resumen a la expo. Teníamos que hacer una introducción larga y con fuentes, entonces me apoyé más de la IA para rellenar esos espacios
    *Gemini para resolver mis dudas sobre el flujo del trabajo con Git
    *Chat generó el estilo CSS para que la interfaz luciera estilo liquid glass.
    *Sugirió Recharts para visualizar de forma sencilla las finanzas.
    *Me ayudó a resolver mis conexiones al configurar mi docker y el front con FastAPI. Más que nada funcionó para tener una mayor comprensión del funcionamiento de docker.
    *Lo usé de apoyó para contenerizar el front y para el funcionamiento de Nginx como proxy inverso.
    *Me ayudó para después de las pruebas revisando los datos en terminal y comprobar la comunicación con FastAPI desde el contendor
    * Formulas para los indicadores financieros.



###Sebas
** Herramientas: ** Claude y chat GPT 
* Para correccion de errores al momento de tratar de conectar los endpoints.
* Correccion del Patch y agregar las exepciones en las que no debe de funcionar o marcar un error.

### Jesus
* **Herramientas utilizadas:** Claude
* **Propósito del uso**
    * Planear la estrucura del proyecto y las tecnologias
    * Apoyo para escribir codigo de backend, especialmente en autenticacion JWT, insights, metricas y parse de transacciones
    * Ayuda en armar el pipeline de CI
    * Scripts de prueba y carga de datos demo
    * Ayuda en redaccion de de documentacion
    * Diagnosticar errores en render (proxy con ngix por https) y corregir meta de ahorro con balance negativo
    * Ayuda con un primer borrador del diagrama ER
    
