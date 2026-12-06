# Sistema de Gestión para Feria Tecnológica Universitaria

Sistema web modular diseñado bajo la metodología **RAD (Desarrollo Rápido de Aplicaciones)** para la organización, registro, evaluación y consulta de resultados de una feria tecnológica universitaria.

---

## Problemática y Actividad

Una universidad necesita desarrollar un sistema para organizar una **feria tecnológica**. El evento está próximo y el sistema debe permitir:

- **Registrar participantes**
- **Registrar proyectos**
- **Evaluar proyectos**
- **Consultar resultados**

Para lograr una entrega rápida antes del evento, el sistema se divide en **3 módulos** desarrollados por equipos distintos:

1. **Módulo de Participantes (Equipo 1):** gestión de alumnos (`matricula`, `nombre_completo`, `semestre` y `grupo`).
2. **Módulo de Proyectos (Equipo 2):** registro de proyectos, vinculación de participantes, `categoria` y `descripcion`.
3. **Módulo de Evaluaciones (Equipo 3):** registro de evaluadores, captura de calificaciones y consulta de resultados.

---

## Parte 1: Datos Compartidos entre Todos los Módulos

Durante la fase inicial se definió un **Modelo de Datos Compartido** y contratos de integración para que los tres equipos trabajen con los mismos nombres de atributos, tipos de datos y llaves de relación sin duplicar información.

### Tablas Maestras (Datos Base)

| Entidad | Clave Primaria (PK) | Campos Compartidos | Tipo de Dato | Módulo Propietario |
| :--- | :--- | :--- | :--- | :--- |
| **Participante** | `matricula` | `nombre_completo`, `semestre`, `grupo`, `estatus` | `VARCHAR(12)`, `VARCHAR(120)`, `INT`, `VARCHAR(10)`, `VARCHAR(15)` | Equipo 1 (Participantes) |
| **Proyecto** | `id_proyecto` | `titulo`, `categoria`, `descripcion` | `INT` (Auto), Texto | Equipo 2 (Proyectos) |
| **Evaluador** | `id_evaluador` | `nombre_evaluador`, `especialidad` | `INT` (Auto), Texto | Equipo 3 (Evaluaciones) |

### Tablas de Relación (Puentes de Integración)

- **`proyecto_participantes`** (Participante – Proyecto): permite vincular varios alumnos a un proyecto mediante `id_proyecto` (FK) y `matricula` (FK). El Equipo 2 únicamente consume la `matricula` validada por el Equipo 1.
- **`evaluaciones`** (Proyecto – Evaluación): registra `id_evaluacion` (PK), `id_proyecto` (FK), `id_evaluador` (FK), `calificacion` (Decimal) y `observaciones`. El Equipo 3 consume `id_proyecto`, `titulo` y `categoria` del Equipo 2.

### Reglas de Negocio y Acuerdos de Integración

1. **Validación de existencia previa:** el Módulo 2 no puede vincular una `matricula` que no haya sido registrada previamente en el Módulo 1 ni a alumnos con estatus `DESHABILITADO`.
2. **Búsqueda en tiempo real y perfil para constancias (Módulo 1):**
   - Exposición de búsqueda dinámica (*autocomplete*) para el Equipo 2 excluyendo bajas.
   - Entrega de `matricula`, `nombre_completo`, `semestre` y `grupo` al Equipo 3 para resultados y constancias.
3. **Estandarización de categorías:** los Equipos 2 y 3 utilizan la misma lista cerrada de categorías (ej. *Software*, *Robótica*, *IoT*, *Inteligencia Artificial*).
4. **Escala única y cálculo de resultados:** escala numérica estandarizada (ej. `0.0` a `100.0`); la calificación final de cada `id_proyecto` corresponde al promedio aritmético de sus evaluaciones.
5. **Integridad referencial en bajas (baja lógica):** no se realiza borrado físico si existen registros o evaluaciones asociadas. En el Módulo 1, la baja cambia el estatus de forma irreversible a `DESHABILITADO` bloqueando el reingreso de esa `matricula`.

---

## Parte 2: Desarrollo Simultáneo (Metodología RAD)

El desarrollo se organiza en **4 fases RAD** que permiten construir y validar los tres módulos en paralelo:

1. **Fase 1 — Planificación de Requisitos (Sesión Conjunta):** definición de alcance, catálogo oficial de categorías y rúbrica de evaluación.
2. **Fase 2 — Diseño de Usuario (Prototipado Rápido):** creación de maquetas funcionales responsivas (PC y móvil) priorizando velocidad de captura y prevención de errores.
3. **Fase 3 — Construcción Rápida (Desarrollo en Paralelo):** cada equipo implementa su módulo de forma simultánea usando lotes de datos de prueba (*Mock Data*) alineados al modelo compartido:
   - **Equipo 1:** altas rápidas (`matricula`, `semestre` 1–9, `grupo`), buscador en tiempo real, edición controlada y baja definitiva (`CP-01` a `CP-06`).
   - **Equipo 2:** registro y consulta de proyectos, administración de categorías y asociación de participantes.
   - **Equipo 3:** registro de evaluadores, captura de calificaciones y tablero de resultados.
4. **Fase 4 — Transición / Cutover (Ensamblaje y Pruebas Integrales):** conexión al repositorio de datos compartido y prueba de flujo completo (*Alta de alumno → Registro de proyecto → Evaluación por jueces → Consulta de resultados*).

### Stack Tecnológico (Prototipo RAD vs. Sistema Real)

| Capa / Función | Prototipado (RAD) | Sistema Real (Propuesta) |
| :--- | :--- | :--- |
| **Control de Versiones** | Git y GitHub (repositorio modular por carpetas) | Git y GitHub (ramas `main` y `develop`) |
| **Frontend** | HTML5, CSS3 y JavaScript puro (responsivo) | HTML5, CSS3, JavaScript / React + Vite |
| **Backend / Lógica** | Simulación en memoria (`localStorage` / JSON) | Node.js (Express) o Python (FastAPI) vía API REST |
| **Base de Datos** | Lote de datos de prueba (*Mock Data* en JSON) | PostgreSQL o MySQL (Relacional) |

---

## Estructura del Repositorio (Mapa de Carpetas)

Mapa general del proyecto para que los 3 equipos ubiquen dónde va cada archivo durante el desarrollo en paralelo y la integración final:

```text
Feria_Tecnologica/
├── .gitignore                              # Reglas para ignorar archivos temporales, .venv/ y *.db
├── README.md                               # Documentación principal, problemática y mapa del proyecto
├── index.html                              # Menú principal que unifica los 3 módulos
├── docs/                                   # Documentación técnica (.md) y referencias visuales
│   ├── Propuesta_Tecnica_RAD.md
│   ├── Especificacion_Tecnica_Equipo_1.md
│   ├── Parte_2_Diseno_Tecnico_Equipo_1.md
│   ├── Especificacion_Tecnica_Equipo_3.md
│   ├── Pantallas Módulo Participantes (1).pdf
│   └── Propuesta_Diseno_UI.jpeg
├── prototipos/                             # Maquetas HTML iniciales de referencia
│   ├── portal_oficial_registro_de_participantes_feria_tecnol_gica.html
│   └── feriatech_simulador.html
├── shared/                                 # Parte 1: Recursos y contratos compartidos
│   ├── schema.sql                          # Script SQL con las 5 tablas maestras y puente
│   ├── styles.css                          # Hoja de estilos base compartida para los módulos
│   └── mock-data/                          # Datos de prueba JSON compartidos entre los 3 equipos
├── backend/                                # API REST centralizada en Python (Flask + SQLite)
│   ├── app.py                              # Servidor Flask y configuración de CORS / rutas base
│   ├── db.py                               # Conexión e inicialización de la base de datos (feria.db)
│   ├── requirements.txt                    # Dependencias de Python (flask, flask-cors, etc.)
│   └── routes/                             # Endpoints separados por módulo para evitar conflictos
│       ├── participantes.py                # Rutas /api/participantes (Equipo 1)
│       ├── proyectos.py                    # Rutas /api/proyectos y categorías (Equipo 2)
│       └── evaluaciones.py                 # Rutas /api/evaluadores, evaluaciones y resultados (Equipo 3)
└── modulos/                                # Parte 2: Desarrollo simultáneo de pantallas (Frontend)
    ├── equipo-1-participantes/index.html   # Plantilla base y pantallas del Módulo 1 (Participantes)
    ├── equipo-2-proyectos/index.html       # Plantilla base y pantallas del Módulo 2 (Proyectos)
    └── equipo-3-evaluaciones/index.html    # Plantilla base y pantallas del Módulo 3 (Evaluaciones)
```

> **Nota para los equipos:** Cada equipo trabaja dentro de su carpeta en `modulos/` (y su archivo correspondiente en `backend/routes/`), manteniendo intactos los contratos de `shared/` para evitar conflictos al combinar cambios.

---

## Instalación y Puesta en Marcha (Entorno Local)

### Requisitos previos
- **Python 3.10 o superior** (incluye `pip` y `venv`).
- **Git** para clonar y trabajar en el repositorio.

### 1. Crear y activar el entorno virtual (`.venv`)

Desde la raíz del proyecto (`Feria_Tecnologica/`):

**En Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

> *Nota:* Si PowerShell bloquea la ejecución de scripts, habilítalos para tu usuario con:
> `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`

**En macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Instalar dependencias

Con el entorno virtual activo (`(.venv)` visible en la terminal), instala las librerías de [backend/requirements.txt](backend/requirements.txt):

```bash
pip install -r backend/requirements.txt
```

### 3. Iniciar el backend (Flask + SQLite)

Ejecuta el servidor desde la raíz del proyecto:

```bash
python backend/app.py
```

- Al iniciar por primera vez, [backend/db.py](backend/db.py) crea automáticamente la base de datos `backend/feria.db` a partir de [shared/schema.sql](shared/schema.sql).
- El servidor queda disponible en `http://127.0.0.1:5000`.
- Puedes comprobar que está activo abriendo `http://127.0.0.1:5000/api/health`.

### 4. Abrir el frontend

- Abre [index.html](index.html) con la extensión **Live Server** de VS Code (recomendado) o directamente en tu navegador para acceder al panel principal y a los tres módulos (`modulos/equipo-1-participantes/`, `modulos/equipo-2-proyectos/` y `modulos/equipo-3-evaluaciones/`).

---

### Documentación (`docs/`)

- [Propuesta_Tecnica_RAD.md](docs/Propuesta_Tecnica_RAD.md): Parte 1 — Modelo de datos compartido, tablas puente, reglas de negocio, fases RAD y referencia visual general ([Propuesta_Diseno_UI.jpeg](docs/Propuesta_Diseno_UI.jpeg)).
- [Especificacion_Tecnica_Equipo_1.md](docs/Especificacion_Tecnica_Equipo_1.md): Estructura oficial de `participantes`, acuerdos de integración con Equipos 2 y 3, política de bajas, requerimientos funcionales (`RF-01` a `RF-04`) y *Mock Data*.
- [Parte_2_Diseno_Tecnico_Equipo_1.md](docs/Parte_2_Diseno_Tecnico_Equipo_1.md): Especificación v2 — Stack RAD vs. producción, modelo de datos (`ACTIVO` / `BAJA DEFINITIVA`, `fecha_baja`, `motivo_baja`), contrato de API, auditoría y 16 casos de prueba (`CP-01` a `CP-16`), con referencia visual en [Pantallas Módulo Participantes (1).pdf](docs/Pantallas%20M%C3%B3dulo%20Participantes%20(1).pdf).
- [Especificacion_Tecnica_Equipo_3.md](docs/Especificacion_Tecnica_Equipo_3.md): Especificación técnica, diseño de interfaces, contrato de endpoints y casos de prueba (`CP-01` a `CP-14`) del Módulo 3 (Evaluaciones y Resultados).

### Prototipos (`prototipos/`)

- [portal_oficial_registro_de_participantes_feria_tecnol_gica.html](prototipos/portal_oficial_registro_de_participantes_feria_tecnol_gica.html): Prototipo funcional del **Módulo de Participantes (Equipo 1)** con registro, estadísticas rápidas y control de bajas.
- [feriatech_simulador.html](prototipos/feriatech_simulador.html): Prototipo funcional del **Módulo de Proyectos (Equipo 2)** con panel principal, registro/edición de proyectos, categorías, asociación de participantes y reportes en `localStorage`.
