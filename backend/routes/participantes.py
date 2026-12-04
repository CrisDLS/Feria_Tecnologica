"""
backend/routes/participantes.py — Rutas del Módulo 1: Gestión de Participantes (Equipo 1).
Expone endpoints para alta, consulta/búsqueda en tiempo real, edición y baja definitiva (DESHABILITADO).
"""

from flask import Blueprint, jsonify

participantes_bp = Blueprint("participantes", __name__)


@participantes_bp.get("/")
def listar_participantes():
    """Lista participantes activos (esqueleto inicial)."""
    return jsonify({"modulo": "participantes", "datos": []})
