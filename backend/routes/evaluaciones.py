"""
backend/routes/evaluaciones.py — Rutas del Módulo de Evaluaciones y Resultados.
Implementa los endpoints de evaluadores, captura/corrección de calificaciones (0.0 a 100.0)
y cálculo de resultados (promedio aritmético + desempate por número de evaluaciones).
"""

from datetime import datetime
import sqlite3
from flask import Blueprint, jsonify, request

from db import get_connection

evaluaciones_bp = Blueprint("evaluaciones", __name__)

CATEGORIAS_OFICIALES = (
    "Software",
    "Robótica",
    "IoT",
    "Inteligencia Artificial",
)


def _now_iso() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M")


def _ensure_extensions(conn: sqlite3.Connection) -> None:
    """Agrega columnas de extensión de Evaluaciones si la BD se inició con shared/schema.sql base."""
    ev_cols = {row["name"] for row in conn.execute("PRAGMA table_info(evaluadores)")}
    if "estatus" not in ev_cols:
        conn.execute(
            "ALTER TABLE evaluadores ADD COLUMN estatus VARCHAR(15) NOT NULL DEFAULT 'ACTIVO'"
        )

    eval_cols = {row["name"] for row in conn.execute("PRAGMA table_info(evaluaciones)")}
    if "fecha_registro" not in eval_cols:
        conn.execute("ALTER TABLE evaluaciones ADD COLUMN fecha_registro DATETIME")
    if "fecha_actualizacion" not in eval_cols:
        conn.execute("ALTER TABLE evaluaciones ADD COLUMN fecha_actualizacion DATETIME")

    conn.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS idx_eval_unico ON evaluaciones(id_proyecto, id_evaluador)"
    )


def _parse_calificacion(raw_val) -> float:
    if isinstance(raw_val, bool) or raw_val is None:
        raise ValueError("La calificación debe ser un número entre 0.0 y 100.0.")
    try:
        val = float(raw_val)
    except (TypeError, ValueError) as exc:
        raise ValueError("La calificación debe ser un valor numérico válido.") from exc
    if val < 0.0 or val > 100.0:
        raise ValueError("La calificación debe estar entre 0.0 y 100.0.")
    return round(val, 1)


@evaluaciones_bp.get("/evaluadores")
def listar_evaluadores():
    """Lista evaluadores registrados (activos por defecto o todos con incluir_inactivos=true)."""
    incluir_inactivos = request.args.get("incluir_inactivos", "false").lower() == "true"
    with get_connection() as conn:
        _ensure_extensions(conn)
        sql = "SELECT id_evaluador, nombre_evaluador, especialidad, estatus FROM evaluadores"
        if not incluir_inactivos:
            sql += " WHERE estatus = 'ACTIVO'"
        sql += " ORDER BY id_evaluador ASC"
        rows = [dict(r) for r in conn.execute(sql).fetchall()]
    return jsonify({"modulo": "evaluadores", "datos": rows})


@evaluaciones_bp.post("/evaluadores")
def crear_evaluador():
    """Registra un nuevo evaluador con estatus ACTIVO."""
    payload = request.get_json(silent=True) or {}
    nombre = str(payload.get("nombre_evaluador", "")).strip()
    especialidad = str(payload.get("especialidad", "")).strip()

    if not nombre or not especialidad:
        return jsonify({"error": "nombre_evaluador y especialidad son obligatorios."}), 400
    if especialidad not in CATEGORIAS_OFICIALES:
        return jsonify({"error": "La especialidad debe pertenecer al catálogo oficial."}), 400

    with get_connection() as conn:
        _ensure_extensions(conn)
        cur = conn.execute(
            "INSERT INTO evaluadores (nombre_evaluador, especialidad, estatus) VALUES (?, ?, 'ACTIVO')",
            (nombre, especialidad),
        )
        row = dict(
            conn.execute(
                "SELECT id_evaluador, nombre_evaluador, especialidad, estatus FROM evaluadores WHERE id_evaluador = ?",
                (cur.lastrowid,),
            ).fetchone()
        )
    return jsonify({"mensaje": "Evaluador registrado.", "dato": row}), 201


@evaluaciones_bp.put("/evaluadores/<int:id_evaluador>")
def actualizar_evaluador(id_evaluador: int):
    """Actualiza nombre o especialidad de un evaluador."""
    payload = request.get_json(silent=True) or {}
    nombre = str(payload.get("nombre_evaluador", "")).strip()
    especialidad = str(payload.get("especialidad", "")).strip()

    if not nombre or not especialidad:
        return jsonify({"error": "nombre_evaluador y especialidad son obligatorios."}), 400
    if especialidad not in CATEGORIAS_OFICIALES:
        return jsonify({"error": "La especialidad debe pertenecer al catálogo oficial."}), 400

    with get_connection() as conn:
        _ensure_extensions(conn)
        cur = conn.execute(
            "UPDATE evaluadores SET nombre_evaluador = ?, especialidad = ? WHERE id_evaluador = ?",
            (nombre, especialidad, id_evaluador),
        )
        if cur.rowcount == 0:
            return jsonify({"error": "Evaluador no encontrado."}), 404
        row = dict(
            conn.execute(
                "SELECT id_evaluador, nombre_evaluador, especialidad, estatus FROM evaluadores WHERE id_evaluador = ?",
                (id_evaluador,),
            ).fetchone()
        )
    return jsonify({"mensaje": "Evaluador actualizado.", "dato": row})


@evaluaciones_bp.patch("/evaluadores/<int:id_evaluador>/estatus")
def cambiar_estatus_evaluador(id_evaluador: int):
    """Baja lógica (INACTIVO) o reactivación (ACTIVO) conservando evaluaciones previas (RN-E1)."""
    payload = request.get_json(silent=True) or {}
    estatus = str(payload.get("estatus", "")).strip().upper()
    if estatus not in ("ACTIVO", "INACTIVO"):
        return jsonify({"error": "estatus debe ser ACTIVO o INACTIVO."}), 400

    with get_connection() as conn:
        _ensure_extensions(conn)
        cur = conn.execute(
            "UPDATE evaluadores SET estatus = ? WHERE id_evaluador = ?",
            (estatus, id_evaluador),
        )
        if cur.rowcount == 0:
            return jsonify({"error": "Evaluador no encontrado."}), 404
    return jsonify({"mensaje": f"Evaluador actualizado a {estatus}.", "id_evaluador": id_evaluador, "estatus": estatus})


@evaluaciones_bp.get("/evaluaciones")
def listar_evaluaciones():
    """Lista todas las evaluaciones o filtra por id_proyecto."""
    id_proyecto = request.args.get("id_proyecto", type=int)
    with get_connection() as conn:
        _ensure_extensions(conn)
        sql = """
            SELECT e.id_evaluacion, e.id_proyecto, e.id_evaluador, e.calificacion,
                   e.observaciones, e.fecha_registro, e.fecha_actualizacion,
                   ev.nombre_evaluador, ev.estatus AS estatus_evaluador
            FROM evaluaciones e
            JOIN evaluadores ev ON ev.id_evaluador = e.id_evaluador
        """
        args = []
        if id_proyecto is not None:
            sql += " WHERE e.id_proyecto = ?"
            args.append(id_proyecto)
        sql += " ORDER BY e.id_evaluacion DESC"
        rows = [dict(r) for r in conn.execute(sql, args).fetchall()]
    return jsonify({"modulo": "evaluaciones", "datos": rows})


@evaluaciones_bp.route("/evaluaciones", methods=["POST", "PUT"])
def guardar_o_corregir_evaluacion():
    """Registra o corrige la calificación de un juez activo para un proyecto existente (RN-E1, RN-E2)."""
    payload = request.get_json(silent=True) or {}
    id_proyecto = payload.get("id_proyecto")
    id_evaluador = payload.get("id_evaluador")
    observaciones = str(payload.get("observaciones", "")).strip() or None

    try:
        calificacion = _parse_calificacion(payload.get("calificacion"))
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    if not id_proyecto or not id_evaluador:
        return jsonify({"error": "id_proyecto e id_evaluador son obligatorios."}), 400

    with get_connection() as conn:
        _ensure_extensions(conn)
        juez = conn.execute(
            "SELECT id_evaluador, estatus FROM evaluadores WHERE id_evaluador = ?",
            (id_evaluador,),
        ).fetchone()
        if not juez:
            return jsonify({"error": "Evaluador no encontrado."}), 404
        if juez["estatus"] != "ACTIVO":
            return jsonify({"error": "Un evaluador INACTIVO no puede capturar calificaciones (RN-E1)."}), 409

        proyecto = conn.execute(
            "SELECT id_proyecto FROM proyectos WHERE id_proyecto = ?",
            (id_proyecto,),
        ).fetchone()
        if not proyecto:
            return jsonify({"error": "Proyecto no registrado (integridad referencial)."}), 404

        existente = conn.execute(
            "SELECT id_evaluacion FROM evaluaciones WHERE id_proyecto = ? AND id_evaluador = ?",
            (id_proyecto, id_evaluador),
        ).fetchone()

        ahora = _now_iso()
        if existente:
            conn.execute(
                """
                UPDATE evaluaciones
                SET calificacion = ?, observaciones = ?, fecha_actualizacion = ?
                WHERE id_evaluacion = ?
                """,
                (calificacion, observaciones, ahora, existente["id_evaluacion"]),
            )
            eval_id = existente["id_evaluacion"]
            status_code = 200
        else:
            cur = conn.execute(
                """
                INSERT INTO evaluaciones (id_proyecto, id_evaluador, calificacion, observaciones, fecha_registro)
                VALUES (?, ?, ?, ?, ?)
                """,
                (id_proyecto, id_evaluador, calificacion, observaciones, ahora),
            )
            eval_id = cur.lastrowid
            status_code = 201

        dato = dict(
            conn.execute("SELECT * FROM evaluaciones WHERE id_evaluacion = ?", (eval_id,)).fetchone()
        )
    return jsonify({"mensaje": "Evaluación guardada.", "dato": dato}), status_code


@evaluaciones_bp.get("/resultados")
def consultar_resultados():
    """Calcula puntaje final (promedio aritmético) por proyecto con desempate RN-E5 y estado Sin evaluar (RN-E3)."""
    categoria = request.args.get("categoria")
    incluir_pendientes = request.args.get("incluir_pendientes", "true").lower() == "true"

    with get_connection() as conn:
        _ensure_extensions(conn)
        sql = """
            SELECT p.id_proyecto,
                   p.titulo,
                   p.categoria,
                   COUNT(e.id_evaluacion) AS num_evaluaciones,
                   CASE
                       WHEN COUNT(e.id_evaluacion) = 0 THEN NULL
                       ELSE ROUND(AVG(e.calificacion), 1)
                   END AS puntaje_final,
                   CASE
                       WHEN COUNT(e.id_evaluacion) = 0 THEN 'Sin evaluar'
                       ELSE 'Evaluado'
                   END AS estado_evaluacion
            FROM proyectos p
            LEFT JOIN evaluaciones e ON e.id_proyecto = p.id_proyecto
        """
        args = []
        if categoria and categoria != "Todas":
            sql += " WHERE p.categoria = ?"
            args.append(categoria)
        sql += " GROUP BY p.id_proyecto, p.titulo, p.categoria"
        if not incluir_pendientes:
            sql += " HAVING COUNT(e.id_evaluacion) > 0"
        sql += " ORDER BY (COUNT(e.id_evaluacion) = 0) ASC, puntaje_final DESC, num_evaluaciones DESC, p.id_proyecto ASC"

        rows = [dict(r) for r in conn.execute(sql, args).fetchall()]

    return jsonify({"modulo": "resultados", "datos": rows})
