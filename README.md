# 🚀 APEXLAB — Plataforma de Registro de Proyectos (Full-Stack Cloud MVP)

![Python](https://img.shields.io/badge/Python-3.x-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![AWS S3](https://img.shields.io/badge/AWS_S3-Static_Hosting-569A31?style=for-the-badge&logo=amazons3&logoColor=white)
![AWS EC2](https://img.shields.io/badge/AWS_EC2-t3.micro-FF9900?style=for-the-badge&logo=amazonec2&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)

**APEXLAB** es una aplicación web full-stack desplegada en la nube para gestionar inscripciones a proyectos tecnológicos (*Cloud AWS, IA Generativa, Sistemas Embebidos, Desarrollo Web, DevOps & CI/CD y Ciberseguridad*). El frontend estático, el backend API y la base de datos están **desacoplados** y comunicados en tiempo real sobre **AWS** y **Supabase**.

---

## 🌐 Demo en vivo

| Componente | Servicio / Plataforma | Enlace directo |
| :--- | :--- | :--- |
| **Frontend (UI)** | Amazon S3 Static Website Hosting | [Abrir APEXLAB](http://apexlab-mvp-frontend-samuel.s3-website.us-east-2.amazonaws.com) |
| **Backend (API)** | AWS EC2 (`t3.micro`) — FastAPI | [http://18.218.33.250:8000](http://18.218.33.250:8000) |
| **Documentación API** | Swagger UI (OpenAPI) | [Ver /docs](http://18.218.33.250:8000/docs) |
| **Estado del servicio** | Health Check Endpoint | [Ver /health](http://18.218.33.250:8000/health) |

> **Nota técnica sobre HTTP:** El frontend se sirve vía *S3 Static Website Hosting* (`http://`) para comunicarse directamente con la instancia EC2 en este MVP sin bloqueos de contenido mixto (*Mixed Content*). En el *Roadmap* se contempla la migración a HTTPS con CloudFront/ALB y dominio propio.

---

## 📸 Vista previa

![Vista previa de APEXLAB](docs/apexlab-preview.png)

---

## 🏗️ Arquitectura en la Nube

El siguiente diagrama muestra cómo fluyen las peticiones desde el navegador del usuario hasta la base de datos en PostgreSQL:

# ApexLab - MVP en AWS

```mermaid
flowchart LR
    U["Usuario (Navegador)"] -->|HTTP GET| S3["Amazon S3 Static Website Hosting"]
    U <-->|REST API / JSON CORS| EC2["AWS EC2 t3.micro FastAPI + Uvicorn"]
    EC2 <-->|SQL / psycopg2| DB[("Supabase PostgreSQL")]
```

### Decisiones técnicas clave

* **Desacoplamiento Frontend / Backend:** Permite actualizar la interfaz en S3 sin reiniciar la API y escalar cada capa de forma independiente.
* **Recuperación automática en Linux:** El backend corre bajo un servicio systemd (`apexlab.service`) en la EC2 para mantenerse activo 24/7 y reiniciarse automáticamente ante fallos o reinicios del servidor.
* **Validación estricta:** Uso de Pydantic en FastAPI para validar datos de entrada (incluyendo formato de correo) y documentación autogenerada con OpenAPI/Swagger.
* **Higiene de seguridad:** Credenciales de base de datos y llaves SSH excluidas del control de versiones mediante `.gitignore` (`.env`, `*.pem`).

---

## 🔄 Flujo de datos (Registro de inscripción)

```mermaid
sequenceDiagram
    actor User as Usuario
    participant FE as Frontend (S3)
    participant API as Backend FastAPI (EC2)
    participant DB as PostgreSQL (Supabase)

    FE->>API: GET /health
    API-->>FE: 200 OK {"status": "ok"}
    User->>FE: Completa formulario y envía
    FE->>API: POST /items (JSON)
    API->>DB: INSERT nueva inscripción
    DB-->>API: Registro guardado
    API-->>FE: 201 Created
    FE->>API: GET /items
    API-->>FE: Lista actualizada
```

---

## 🔌 Endpoints principales

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Verifica el estado operativo del servicio (`{"status": "ok"}`). |
| GET | `/items` | Lista las inscripciones registradas en PostgreSQL (ordenadas por fecha). |
| POST | `/items` | Valida y registra una nueva inscripción en la base de datos. |

---

## 📂 Estructura del repositorio

```text
.
├── backend/
│   ├── main.py             # API FastAPI, CORS, validaciones y conexión a BD
│   └── requirements.txt    # Dependencias de Python
├── frontend/
│   ├── index.html          # Estructura de la interfaz web
│   ├── styles.css          # Estilos y diseño responsivo (tema oscuro)
│   └── app.js              # Consumo de la API (/health, GET/POST /items)
├── docs/
│   └── apexlab-preview.png # Captura de pantalla del MVP en producción
├── .gitignore              # Exclusión de .env, *.pem, .venv, __pycache__
└── README.md
```

---

## 💻 Ejecución en local

### 1. Clonar el repositorio

```bash
git clone https://github.com/Samu-MasterCloud/app-aws-mvp.git
cd app-aws-mvp
```

### 2. Configurar y levantar el backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # En Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Crea un archivo `.env` en `backend/` con tu cadena de conexión a PostgreSQL (no lo subas a Git):

```env
DATABASE_URL=postgresql://usuario:password@host:5432/postgres
```

Inicia el servidor:

```bash
uvicorn main:app --reload
```

### 3. Abrir el frontend

Abre `frontend/index.html` con Live Server (o cualquier servidor estático local) y, si pruebas contra tu backend local, ajusta la URL base de la API en `frontend/app.js` a `http://127.0.0.1:8000`.

---

## 🗺️ Mejoras futuras (Roadmap)

- [ ] Habilitar HTTPS con Amazon CloudFront (frontend) y un proxy inverso con Nginx/Caddy o Load Balancer (backend).
- [ ] Automatizar el despliegue de `frontend/` a S3 mediante GitHub Actions (CI/CD).
- [ ] Restringir la política de CORS al dominio específico de producción en lugar de `*`.
- [ ] Agregar paginación, filtros por categoría y panel de administración básico con autenticación.

---

## 👤 Autor

**Samuel Isaías Quispe Vargas**
Estudiante de Ingeniería Electrónica — Universidad Nacional de Ingeniería (UNI)
