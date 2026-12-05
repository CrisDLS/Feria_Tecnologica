"""
backend/tests/test_participantes.py — Pruebas automatizadas del Módulo 1 (CP-01 a CP-15).
Usa una base de datos SQLite temporal aislada e inicializada con shared/schema.sql y Mock Data.
"""

import gc
from pathlib import Path
import sys
import tempfile
import unittest

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import app as flask_app_module
import db as db_module
from routes import participantes as participantes_module


HEADERS_ORG = {
    "X-Rol": "ORGANIZADOR",
    "X-Actor": "Tester Equipo 1",
}


class ParticipantesApiTestCase(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.temp_db_path = Path(self.temp_dir.name) / "test_feria.db"
        self.original_db_path = db_module.DB_PATH
        db_module.DB_PATH = self.temp_db_path

        db_module.init_db()
        participantes_module.seed_participantes_if_empty()

        flask_app_module.app.config["TESTING"] = True
        self.client = flask_app_module.app.test_client()

    def tearDown(self):
        db_module.DB_PATH = self.original_db_path
        gc.collect()
        self.temp_dir.cleanup()

    def test_cp01_registro_exitoso_y_auditoria(self):
        res = self.client.post(
            "/api/participantes",
            headers=HEADERS_ORG,
            json={
                "matricula": "20250110",
                "nombre_completo": "Luis Pérez",
                "semestre": 3,
                "grupo": "302",
            },
        )
        self.assertEqual(res.status_code, 201)
        body = res.get_json()
        self.assertEqual(body["matricula"], "20250110")
        self.assertEqual(body["estatus"], "ACTIVO")

        list_res = self.client.get("/api/participantes?q=20250110")
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(len(list_res.get_json()), 1)

        aud_res = self.client.get("/api/participantes/auditoria?matricula=20250110")
        self.assertEqual(aud_res.status_code, 200)
        aud = aud_res.get_json()
        self.assertEqual(aud[0]["accion"], "ALTA")
        self.assertEqual(aud[0]["actor"], "Tester Equipo 1")

    def test_cp02_matricula_duplicada(self):
        res = self.client.post(
            "/api/participantes",
            headers=HEADERS_ORG,
            json={
                "matricula": "20240101",
                "nombre_completo": "Otro Alumno",
                "semestre": 5,
                "grupo": "501",
            },
        )
        self.assertEqual(res.status_code, 409)
        self.assertIn("ACTIVA", res.get_json()["error"])

    def test_cp03_busqueda_tiempo_real(self):
        res_grupo = self.client.get("/api/participantes?q=501")
        self.assertEqual(res_grupo.status_code, 200)
        matriculas = {item["matricula"] for item in res_grupo.get_json()}
        self.assertEqual(matriculas, {"20240101", "20240128"})

        res_nombre = self.client.get("/api/participantes?q=Ana")
        self.assertEqual(res_nombre.status_code, 200)
        self.assertEqual(len(res_nombre.get_json()), 1)
        self.assertEqual(res_nombre.get_json()[0]["matricula"], "20240101")

    def test_cp04_baja_definitiva_y_bloqueo_reingreso(self):
        baja_res = self.client.post(
            "/api/participantes/20240102/baja",
            headers=HEADERS_ORG,
            json={"motivo_baja": "Cambio de horario"},
        )
        self.assertEqual(baja_res.status_code, 200)
        baja_body = baja_res.get_json()
        self.assertEqual(baja_body["estatus"], "BAJA DEFINITIVA")
        self.assertIsNotNone(baja_body["fecha_baja"])
        self.assertEqual(baja_body["motivo_baja"], "Cambio de horario")

        reingreso_res = self.client.post(
            "/api/participantes",
            headers=HEADERS_ORG,
            json={
                "matricula": "20240102",
                "nombre_completo": "Carlos Ramírez Soto",
                "semestre": 3,
                "grupo": "302",
            },
        )
        self.assertEqual(reingreso_res.status_code, 409)
        error_msg = reingreso_res.get_json()["error"]
        self.assertIn("BAJA DEFINITIVA", error_msg)
        self.assertNotIn("Carlos", error_msg)

        aud_res = self.client.get("/api/participantes/auditoria?matricula=20240102")
        self.assertEqual(aud_res.get_json()[0]["accion"], "BAJA")
        self.assertEqual(aud_res.get_json()[0]["motivo"], "Cambio de horario")
        self.assertEqual(aud_res.get_json()[0]["valor_anterior"]["estatus"], "ACTIVO")

    def test_cp05_equipo2_consulta_excluye_bajas(self):
        res = self.client.get("/api/participantes?estatus=ACTIVO&q=20240140")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), [])

        res_todos_activos = self.client.get("/api/participantes?estatus=ACTIVO")
        self.assertEqual(res_todos_activos.status_code, 200)
        for item in res_todos_activos.get_json():
            self.assertEqual(item["estatus"], "ACTIVO")

    def test_cp06_equipo3_consulta_activo(self):
        res = self.client.get("/api/participantes/20240101")
        self.assertEqual(res.status_code, 200)
        body = res.get_json()
        self.assertEqual(
            set(body.keys()),
            {"matricula", "nombre_completo", "semestre", "grupo", "estatus"},
        )
        self.assertEqual(body["matricula"], "20240101")
        self.assertEqual(body["nombre_completo"], "Ana Sofía Martínez López")
        self.assertEqual(body["semestre"], 5)
        self.assertEqual(body["grupo"], "501")

    def test_cp08_matricula_formato_invalido(self):
        for invalida in ("2024A1", "123", "202401019", "ABCDEFGH", ""):
            res = self.client.post(
                "/api/participantes",
                headers=HEADERS_ORG,
                json={
                    "matricula": invalida,
                    "nombre_completo": "Alumno Prueba",
                    "semestre": 4,
                    "grupo": "401",
                },
            )
            self.assertEqual(res.status_code, 400, f"Debió rechazar '{invalida}'")

    def test_cp09_semestre_fuera_de_rango(self):
        for sem_invalido in (0, 10, -1, 3.5, True, "abc"):
            res = self.client.post(
                "/api/participantes",
                headers=HEADERS_ORG,
                json={
                    "matricula": "20250999",
                    "nombre_completo": "Alumno Prueba",
                    "semestre": sem_invalido,
                    "grupo": "401",
                },
            )
            self.assertEqual(res.status_code, 400, f"Debió rechazar semestre={sem_invalido!r}")

    def test_cp10_normalizacion_mayusculas_y_espacios(self):
        res = self.client.post(
            "/api/participantes",
            headers=HEADERS_ORG,
            json={
                "matricula": " 20250120 ",
                "nombre_completo": "Elena  Vázquez   Mora",
                "semestre": 2,
                "grupo": " a ",
            },
        )
        self.assertEqual(res.status_code, 201)
        body = res.get_json()
        self.assertEqual(body["matricula"], "20250120")
        self.assertEqual(body["grupo"], "A")
        self.assertEqual(body["nombre_completo"], "Elena Vázquez Mora")

        # Minúsculas en matrícula con letras también se normalizan antes de validar formato
        bad = self.client.post(
            "/api/participantes",
            headers=HEADERS_ORG,
            json={
                "matricula": "2024a1",
                "nombre_completo": "Alumno Prueba",
                "semestre": 2,
                "grupo": "b",
            },
        )
        self.assertEqual(bad.status_code, 400)

    def test_cp11_edicion_con_matricula_inmutable(self):
        res = self.client.put(
            "/api/participantes/20240101",
            headers=HEADERS_ORG,
            json={
                "nombre_completo": "Ana Sofía Martínez López-Actualizada",
                "semestre": 6,
                "grupo": "601",
            },
        )
        self.assertEqual(res.status_code, 200)
        body = res.get_json()
        self.assertEqual(body["matricula"], "20240101")
        self.assertEqual(body["semestre"], 6)
        self.assertEqual(body["grupo"], "601")

        # Intento de alterar matrícula en payload debe ser rechazado
        res_inmutable = self.client.put(
            "/api/participantes/20240101",
            headers=HEADERS_ORG,
            json={
                "matricula": "20249999",
                "nombre_completo": "Ana Sofía Martínez",
                "semestre": 6,
                "grupo": "601",
            },
        )
        self.assertEqual(res_inmutable.status_code, 400)

        aud = self.client.get("/api/participantes/auditoria?matricula=20240101").get_json()
        self.assertEqual(aud[0]["accion"], "EDICION")
        self.assertEqual(aud[0]["valor_anterior"]["grupo"], "501")

    def test_cp12_baja_sin_motivo_rechazada(self):
        for payload in ({}, {"motivo_baja": ""}, {"motivo_baja": "   "}):
            res = self.client.post(
                "/api/participantes/20240102/baja",
                headers=HEADERS_ORG,
                json=payload,
            )
            self.assertEqual(res.status_code, 400)

    def test_cp13_equipo3_consulta_baja_devuelve_409_sin_nombre(self):
        res = self.client.get("/api/participantes/20240140")
        self.assertEqual(res.status_code, 409)
        body = res.get_json()
        self.assertNotIn("nombre_completo", body)
        self.assertNotIn("Fernanda", body["error"])

    def test_cp14_matricula_inexistente_devuelve_404(self):
        res = self.client.get("/api/participantes/99999999")
        self.assertEqual(res.status_code, 404)

    def test_cp15_permisos_solo_lectura(self):
        for headers in ({}, {"X-Rol": "EQUIPO_2"}, {"X-Rol": "EQUIPO_3"}, {"X-Rol": "CONSULTA"}):
            r_post = self.client.post(
                "/api/participantes",
                headers=headers,
                json={
                    "matricula": "20250888",
                    "nombre_completo": "Sin Permiso",
                    "semestre": 4,
                    "grupo": "401",
                },
            )
            self.assertEqual(r_post.status_code, 403)

            r_put = self.client.put(
                "/api/participantes/20240101",
                headers=headers,
                json={"nombre_completo": "Sin Permiso", "semestre": 5, "grupo": "501"},
            )
            self.assertEqual(r_put.status_code, 403)

            r_baja = self.client.post(
                "/api/participantes/20240101/baja",
                headers=headers,
                json={"motivo_baja": "No autorizado"},
            )
            self.assertEqual(r_baja.status_code, 403)


if __name__ == "__main__":
    unittest.main()
