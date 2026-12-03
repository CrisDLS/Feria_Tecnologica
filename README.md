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

## Estructura del Repositorio

```text
Feria_Tecnologica/
├── README.md
├── docs/
│   ├── Propuesta Técnica RAD - Sistema Feria Tecnológica (1).pdf
│   ├── Especificación Técnica y Acuerdos - Equipo 1 (Participantes).pdf
│   └── Parte 2_ Diseño Técnico, Pantallas y Pruebas - Equipo 1.pdf
└── prototipos/
    ├── portal_oficial_registro_de_participantes_feria_tecnol_gica.html
    └── feriatech_simulador.html
```

### Documentación (`docs/`)

- [Propuesta Técnica RAD - Sistema Feria Tecnológica (1).pdf](docs/Propuesta%20T%C3%A9cnica%20RAD%20-%20Sistema%20Feria%20Tecnol%C3%B3gica%20(1).pdf): Parte 1 — Modelo de datos compartido, tablas puente, reglas de negocio y fases RAD para los 3 equipos.
- [Especificación Técnica y Acuerdos - Equipo 1 (Participantes).pdf](docs/Especificaci%C3%B3n%20T%C3%A9cnica%20y%20Acuerdos%20-%20Equipo%201%20(Participantes).pdf): Estructura oficial de `participantes`, acuerdos de integración con Equipos 2 y 3, política de bajas, requerimientos funcionales (`RF-01` a `RF-04`) y *Mock Data*.
- [Parte 2: Diseño Técnico, Pantallas y Pruebas - Equipo 1.pdf](docs/Parte%202_%20Dise%C3%B1o%20T%C3%A9cnico,%20Pantallas%20y%20Pruebas%20-%20Equipo%201.pdf): Stack tecnológico RAD vs. producción, wireframes de pantallas y matriz de casos de prueba (`CP-01` a `CP-06`).

### Prototipos (`prototipos/`)

- [portal_oficial_registro_de_participantes_feria_tecnol_gica.html](prototipos/portal_oficial_registro_de_participantes_feria_tecnol_gica.html): Prototipo funcional del **Módulo de Participantes (Equipo 1)** con registro, estadísticas rápidas y control de bajas.
- [feriatech_simulador.html](prototipos/feriatech_simulador.html): Prototipo funcional del **Módulo de Proyectos (Equipo 2)** con panel principal, registro/edición de proyectos, categorías, asociación de participantes y reportes en `localStorage`.
