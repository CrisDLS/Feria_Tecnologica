"""
backend/app.py — Servidor principal en Flask para el Sistema de Gestión de Feria Tecnológica.
Configura CORS, inicializa la base de datos compartida y registra los Blueprints de cada equipo.
"""

from flask import Flask, jsonify
from flask_cors import CORS

from db import init_db
from routes.participantes import participantes_bp
from routes.proyectos import proyectos_bp
from routes.evaluaciones import evaluaciones_bp

app = Flask(__name__)
CORS(app)

# Registrar rutas por módulo
app.register_blueprint(participantes_bp, url_prefix="/api/participantes")
app.register_blueprint(proyectos_bp, url_prefix="/api/proyectos")
app.register_blueprint(evaluaciones_bp, url_prefix="/api")


@app.get("/api/health")
def health_check():
    """Endpoint de prueba para verificar que el servidor Flask está activo."""
    return jsonify({"status": "ok", "servicio": "Feria Tecnológica API"})


if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)
