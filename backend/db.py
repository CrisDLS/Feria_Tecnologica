"""
backend/db.py — Conexión e inicialización de la base de datos SQLite (feria.db).
Lee el contrato compartido en shared/schema.sql para crear las tablas si no existen.
"""

import sqlite3
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "backend" / "feria.db"
SCHEMA_PATH = BASE_DIR / "shared" / "schema.sql"


def get_connection() -> sqlite3.Connection:
    """Retorna una conexión a SQLite con llaves foráneas habilitadas y filas tipo diccionario."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    """Inicializa la base de datos ejecutando shared/schema.sql."""
    schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
    with get_connection() as conn:
        conn.executescript(schema_sql)
