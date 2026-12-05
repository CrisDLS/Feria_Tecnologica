"""
backend/routes/participantes.py — Rutas del Módulo 1: Gestión de Participantes (Equipo 1).
Expone endpoints para alta, consulta/búsqueda en tiempo real, edición, baja definitiva y auditoría.
"""

from contextlib import contextmanager
from datetime import datetime, timezone
import json
from pathlib import Path
import re

from flask import Blueprint, jsonify, request

from db import BASE_DIR, get_connection

participantes_bp = Blueprint("participantes", __name__)

ESTATUS_ACTIVO = "ACTIVO"
ESTATUS_BAJA = "BAJA DEFINITIVA"
ROLES_ESCRITURA = {"ORGANIZADOR", "EQUIPO_1"}
MATRICULA_RE = re.compile(r"^\d{8}$")
MOCK_DATA_PATH = BASE_DIR / "shared" / "mock-data" / "participantes.json"


def _ahora_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def _db_session():
    conn = get_connection()
    try:
        with conn:
            yield conn
    finally:
        conn.close()


def _normalizar_matricula(raw) -> str:
    if raw is None:
        return ""
    return re.sub(r"\s+", "", str(raw)).upper()


def _normalizar_grupo(raw) -> str:
    if raw is None:
        return ""
    return re.sub(r"\s+", "", str(raw)).upper()


def _obtener_actor() -> str:
    actor = request.headers.get("X-Actor", "").strip()
    return actor or "Organizador Equipo 1"


def _verificar_permiso_escritura():
    rol = re.sub(r"\s+", "_", request.headers.get("X-Rol", "").strip()).upper()
    if rol not in ROLES_ESCRITURA:
        return (
            jsonify(
                {
                    "error": (
                        "Operación no permitida: solo el rol ORGANIZADOR "
                        "(Equipo 1) puede modificar participantes."
                    )
                }
            ),
            403,
        )
    return None


def _validar_datos_academicos(data: dict) -> tuple[dict | None, str | None]:
    if not isinstance(data, dict):
        return None, "El cuerpo de la petición debe ser un objeto JSON válido."

    raw_nombre = data.get("nombre_completo")
    if not isinstance(raw_nombre, str):
        return None, "El nombre completo es obligatorio y debe ser texto."
    nombre_completo = re.sub(r"\s+", " ", raw_nombre).strip()
    if not (3 <= len(nombre_completo) <= 100):
        return None, "El nombre completo debe tener entre 3 y 100 caracteres."

    raw_semestre = data.get("semestre")
    if isinstance(raw_semestre, bool) or isinstance(raw_semestre, float):
        return None, "El semestre debe ser un número entero entre 1 y 9."
    if isinstance(raw_semestre, int):
        semestre = raw_semestre
    elif isinstance(raw_semestre, str) and re.fullmatch(r"-?\d+", raw_semestre.strip()):
        semestre = int(raw_semestre.strip())
    else:
        return None, "El semestre debe ser un número entero entre 1 y 9."

    if not (1 <= semestre <= 9):
        return None, "El semestre debe estar en el rango de 1 a 9."

    raw_grupo = data.get("grupo")
    if not isinstance(raw_grupo, str):
        return None, "El grupo es obligatorio y debe ser texto."
    grupo = _normalizar_grupo(raw_grupo)
    if not (1 <= len(grupo) <= 5):
        return None, "El grupo debe tener entre 1 y 5 caracteres."

    return {
        "nombre_completo": nombre_completo,
        "semestre": semestre,
        "grupo": grupo,
    }, None


def _row_to_dict(row, incluir_baja: bool = True) -> dict:
    item = {
        "matricula": row["matricula"],
        "nombre_completo": row["nombre_completo"],
        "semestre": row["semestre"],
        "grupo": row["grupo"],
        "estatus": row["estatus"],
    }
    if incluir_baja:
        item["fecha_baja"] = row["fecha_baja"]
        item["motivo_baja"] = row["motivo_baja"]
    return item


def _registrar_auditoria(
    conn,
    matricula: str,
    accion: str,
    actor: str,
    valor_anterior: dict | None = None,
    motivo: str | None = None,
) -> None:
    conn.execute(
        """
        INSERT INTO participantes_auditoria
            (matricula, accion, actor, fecha_hora, valor_anterior, motivo)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            matricula,
            accion,
            actor,
            _ahora_iso(),
            json.dumps(valor_anterior, ensure_ascii=False) if valor_anterior is not None else None,
            motivo,
        ),
    )


def seed_participantes_if_empty() -> int:
    """Carga el lote inicial de shared/mock-data/participantes.json si la tabla está vacía."""
    if not MOCK_DATA_PATH.exists():
        return 0

    datos = json.loads(MOCK_DATA_PATH.read_text(encoding="utf-8"))
    with _db_session() as conn:
        total = conn.execute("SELECT COUNT(*) FROM participantes").fetchone()[0]
        if total > 0:
            return 0

        insertados = 0
        for item in datos:
            matricula = _normalizar_matricula(item.get("matricula"))
            estatus = item.get("estatus", ESTATUS_ACTIVO)
            fecha_baja = item.get("fecha_baja")
            motivo_baja = item.get("motivo_baja")
            conn.execute(
                """
                INSERT INTO participantes
                    (matricula, nombre_completo, semestre, grupo, estatus, fecha_baja, motivo_baja)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    matricula,
                    item["nombre_completo"].strip(),
                    int(item["semestre"]),
                    _normalizar_grupo(item["grupo"]),
                    estatus,
                    fecha_baja,
                    motivo_baja,
                ),
            )
            accion = "BAJA" if estatus == ESTATUS_BAJA else "ALTA"
            _registrar_auditoria(
                conn,
                matricula,
                accion,
                "Seed Inicial",
                valor_anterior=None,
                motivo=motivo_baja if estatus == ESTATUS_BAJA else None,
            )
            insertados += 1
        return insertados


@participantes_bp.route("", methods=["GET"], strict_slashes=False)
def listar_participantes():
    """Lista participantes con filtrado opcional por estatus y búsqueda en tiempo real (q)."""
    estatus_param = request.args.get("estatus", "").strip().upper()
    query_param = request.args.get("q", "").strip().lower()

    condiciones = []
    parametros = []

    if estatus_param and estatus_param != "TODOS":
        if estatus_param not in {ESTATUS_ACTIVO, ESTATUS_BAJA}:
            return jsonify({"error": "Estatus de filtro inválido."}), 400
        condiciones.append("estatus = ?")
        parametros.append(estatus_param)

    if query_param:
        like = f"%{query_param}%"
        condiciones.append(
            "(LOWER(matricula) LIKE ? OR LOWER(nombre_completo) LIKE ? "
            "OR LOWER(grupo) LIKE ? OR CAST(semestre AS TEXT) LIKE ?)"
        )
        parametros.extend([like, like, like, like])

    sql = (
        "SELECT matricula, nombre_completo, semestre, grupo, estatus, fecha_baja, motivo_baja "
        "FROM participantes"
    )
    if condiciones:
        sql += " WHERE " + " AND ".join(condiciones)
    sql += " ORDER BY matricula ASC"

    with _db_session() as conn:
        rows = conn.execute(sql, parametros).fetchall()

    return jsonify([_row_to_dict(row) for row in rows]), 200


@participantes_bp.get("/auditoria")
def listar_auditoria():
    """Consulta el historial de auditoría de altas, ediciones y bajas."""
    matricula = _normalizar_matricula(request.args.get("matricula", ""))
    sql = (
        "SELECT id_auditoria, matricula, accion, actor, fecha_hora, valor_anterior, motivo "
        "FROM participantes_auditoria"
    )
    params = []
    if matricula:
        sql += " WHERE matricula = ?"
        params.append(matricula)
    sql += " ORDER BY id_auditoria DESC"

    with _db_session() as conn:
        rows = conn.execute(sql, params).fetchall()

    eventos = []
    for row in rows:
        valor_anterior = None
        if row["valor_anterior"]:
            valor_anterior = json.loads(row["valor_anterior"])
        eventos.append(
            {
                "id_auditoria": row["id_auditoria"],
                "matricula": row["matricula"],
                "accion": row["accion"],
                "actor": row["actor"],
                "fecha_hora": row["fecha_hora"],
                "valor_anterior": valor_anterior,
                "motivo": row["motivo"],
            }
        )
    return jsonify(eventos), 200


@participantes_bp.get("/<matricula>")
def obtener_participante(matricula: str):
    """Devuelve el perfil de un participante activo o 404/409 según estado."""
    mat = _normalizar_matricula(matricula)

    with _db_session() as conn:
        row = conn.execute(
            "SELECT matricula, nombre_completo, semestre, grupo, estatus, fecha_baja, motivo_baja "
            "FROM participantes WHERE matricula = ?",
            (mat,),
        ).fetchone()

    if not row:
        return jsonify({"error": "La matrícula no existe.", "matricula": mat}), 404

    if row["estatus"] == ESTATUS_BAJA:
        return (
            jsonify(
                {
                    "error": (
                        f"Reingreso bloqueado: la matrícula {mat} pertenece a un alumno "
                        "con BAJA DEFINITIVA y no puede volver a inscribirse en esta edición."
                    ),
                    "estatus": ESTATUS_BAJA,
                    "matricula": mat,
                }
            ),
            409,
        )

    return jsonify(_row_to_dict(row, incluir_baja=False)), 200


@participantes_bp.route("", methods=["POST"], strict_slashes=False)
def crear_participante():
    """Registra un nuevo participante activo (solo Equipo 1 / ORGANIZADOR)."""
    error_permiso = _verificar_permiso_escritura()
    if error_permiso:
        return error_permiso

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Cuerpo JSON inválido o faltante."}), 400

    matricula = _normalizar_matricula(data.get("matricula"))
    if not MATRICULA_RE.fullmatch(matricula):
        return (
            jsonify(
                {
                    "error": (
                        "Formato inválido: la matrícula debe contener exactamente "
                        "8 dígitos numéricos."
                    )
                }
            ),
            400,
        )

    datos, error_datos = _validar_datos_academicos(data)
    if error_datos:
        return jsonify({"error": error_datos}), 400

    actor = _obtener_actor()

    with _db_session() as conn:
        existente = conn.execute(
            "SELECT matricula, estatus FROM participantes WHERE matricula = ?",
            (matricula,),
        ).fetchone()

        if existente:
            if existente["estatus"] == ESTATUS_BAJA:
                return (
                    jsonify(
                        {
                            "error": (
                                f"Reingreso bloqueado: la matrícula {matricula} pertenece a un alumno "
                                "con BAJA DEFINITIVA y no puede volver a inscribirse en esta edición."
                            ),
                            "estatus": ESTATUS_BAJA,
                            "matricula": matricula,
                        }
                    ),
                    409,
                )
            return (
                jsonify(
                    {
                        "error": "Esta matrícula ya está registrada como ACTIVA.",
                        "estatus": ESTATUS_ACTIVO,
                        "matricula": matricula,
                    }
                ),
                409,
            )

        conn.execute(
            """
            INSERT INTO participantes
                (matricula, nombre_completo, semestre, grupo, estatus, fecha_baja, motivo_baja)
            VALUES (?, ?, ?, ?, ?, NULL, NULL)
            """,
            (
                matricula,
                datos["nombre_completo"],
                datos["semestre"],
                datos["grupo"],
                ESTATUS_ACTIVO,
            ),
        )
        _registrar_auditoria(conn, matricula, "ALTA", actor)

        creado = conn.execute(
            "SELECT matricula, nombre_completo, semestre, grupo, estatus, fecha_baja, motivo_baja "
            "FROM participantes WHERE matricula = ?",
            (matricula,),
        ).fetchone()

    return jsonify(_row_to_dict(creado)), 201


@participantes_bp.put("/<matricula>")
def actualizar_participante(matricula: str):
    """Edita nombre_completo, semestre y grupo de un participante activo."""
    error_permiso = _verificar_permiso_escritura()
    if error_permiso:
        return error_permiso

    mat = _normalizar_matricula(matricula)
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "Cuerpo JSON inválido o faltante."}), 400

    if "matricula" in data and data["matricula"] is not None:
        mat_body = _normalizar_matricula(data["matricula"])
        if mat_body != mat:
            return jsonify({"error": "La matrícula es inmutable y no puede modificarse."}), 400

    datos, error_datos = _validar_datos_academicos(data)
    if error_datos:
        return jsonify({"error": error_datos}), 400

    actor = _obtener_actor()

    with _db_session() as conn:
        actual = conn.execute(
            "SELECT matricula, nombre_completo, semestre, grupo, estatus, fecha_baja, motivo_baja "
            "FROM participantes WHERE matricula = ?",
            (mat,),
        ).fetchone()

        if not actual:
            return jsonify({"error": "La matrícula no existe.", "matricula": mat}), 404

        if actual["estatus"] == ESTATUS_BAJA:
            return (
                jsonify(
                    {
                        "error": (
                            f"Operación bloqueada: la matrícula {mat} tiene BAJA DEFINITIVA "
                            "y no puede editarse."
                        )
                    }
                ),
                409,
            )

        valor_anterior = _row_to_dict(actual, incluir_baja=False)
        conn.execute(
            """
            UPDATE participantes
            SET nombre_completo = ?, semestre = ?, grupo = ?
            WHERE matricula = ?
            """,
            (datos["nombre_completo"], datos["semestre"], datos["grupo"], mat),
        )
        _registrar_auditoria(conn, mat, "EDICION", actor, valor_anterior=valor_anterior)

        actualizado = conn.execute(
            "SELECT matricula, nombre_completo, semestre, grupo, estatus, fecha_baja, motivo_baja "
            "FROM participantes WHERE matricula = ?",
            (mat,),
        ).fetchone()

    return jsonify(_row_to_dict(actualizado)), 200


@participantes_bp.post("/<matricula>/baja")
def dar_baja_participante(matricula: str):
    """Registra la baja definitiva irreversible con motivo obligatorio."""
    error_permiso = _verificar_permiso_escritura()
    if error_permiso:
        return error_permiso

    mat = _normalizar_matricula(matricula)
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "El motivo de la baja es obligatorio."}), 400

    raw_motivo = data.get("motivo_baja")
    if not isinstance(raw_motivo, str) or not raw_motivo.strip():
        return jsonify({"error": "El motivo de la baja es obligatorio."}), 400
    motivo_baja = re.sub(r"\s+", " ", raw_motivo).strip()

    actor = _obtener_actor()
    fecha_baja = _ahora_iso()

    with _db_session() as conn:
        actual = conn.execute(
            "SELECT matricula, nombre_completo, semestre, grupo, estatus, fecha_baja, motivo_baja "
            "FROM participantes WHERE matricula = ?",
            (mat,),
        ).fetchone()

        if not actual:
            return jsonify({"error": "La matrícula no existe.", "matricula": mat}), 404

        if actual["estatus"] == ESTATUS_BAJA:
            return (
                jsonify(
                    {
                        "error": f"La matrícula {mat} ya cuenta con BAJA DEFINITIVA.",
                        "matricula": mat,
                    }
                ),
                409,
            )

        valor_anterior = _row_to_dict(actual, incluir_baja=False)
        conn.execute(
            """
            UPDATE participantes
            SET estatus = ?, fecha_baja = ?, motivo_baja = ?
            WHERE matricula = ?
            """,
            (ESTATUS_BAJA, fecha_baja, motivo_baja, mat),
        )
        _registrar_auditoria(
            conn,
            mat,
            "BAJA",
            actor,
            valor_anterior=valor_anterior,
            motivo=motivo_baja,
        )

        actualizado = conn.execute(
            "SELECT matricula, nombre_completo, semestre, grupo, estatus, fecha_baja, motivo_baja "
            "FROM participantes WHERE matricula = ?",
            (mat,),
        ).fetchone()

    return jsonify(_row_to_dict(actualizado)), 200
