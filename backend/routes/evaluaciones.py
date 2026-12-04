"""
backend/routes/evaluaciones.py — Rutas del Módulo 3: Evaluaciones y Resultados (Equipo 3).
Expone endpoints para registro de evaluadores, captura de calificaciones y consulta de resultados.
"""

from flask import Blueprint, jsonify

evaluaciones_bp = Blueprint("evaluaciones", __name__)


@evaluaciones_bp.get("/evaluadores")
def listar_evaluadores():
    """Lista evaluadores registrados (esqueleto inicial)."""
    return jsonify({"modulo": "evaluadores", "datos": []})


@evaluaciones_bp.get("/resultados")
def consultar_resultados():
    """Consulta resultados finales promedio por proyecto (esqueleto inicial)."""
    return jsonify({"modulo": "resultados", "datos": []})
