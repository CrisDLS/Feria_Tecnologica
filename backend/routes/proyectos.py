"""
backend/routes/proyectos.py — Rutas del Módulo 2: Gestión de Proyectos (Equipo 2).
Expone endpoints para registro de proyectos, categorías y vinculación de participantes por matrícula.
"""

from flask import Blueprint, jsonify

proyectos_bp = Blueprint("proyectos", __name__)


@proyectos_bp.get("/")
def listar_proyectos():
    """Lista proyectos registrados (esqueleto inicial)."""
    return jsonify({"modulo": "proyectos", "datos": []})
