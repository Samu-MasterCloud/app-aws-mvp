import os
from typing import List
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
import psycopg2
from psycopg2.extras import RealDictCursor

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")

app = FastAPI(title="MVP Inscripciones API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class InscripcionIn(BaseModel):
    nombre: str
    correo: EmailStr
    proyecto: str

def get_conn():
    if not DATABASE_URL:
        raise RuntimeError("Falta DATABASE_URL en .env")
    return psycopg2.connect(DATABASE_URL, sslmode="require")

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/items", response_model=List[dict])
def listar_items():
    try:
        with get_conn() as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute("SELECT id, nombre, correo, proyecto, creado_en FROM inscripciones ORDER BY id DESC;")
                return cur.fetchall()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/items", status_code=201)
def crear_item(item: InscripcionIn):
    try:
        with get_conn() as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    INSERT INTO inscripciones (nombre, correo, proyecto)
                    VALUES (%s, %s, %s)
                    RETURNING id, nombre, correo, proyecto, creado_en;
                    """,
                    (item.nombre, item.correo, item.proyecto),
                )
                row = cur.fetchone()
                conn.commit()
                return row
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))