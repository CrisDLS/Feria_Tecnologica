# Especificación Técnica, Diseño de Interfaces y Pruebas — Equipo 3 (Módulo de Evaluaciones)

**Sistema:** Sistema de Gestión para Feria Tecnológica Universitaria  
**Módulo:** Evaluaciones y Resultados (Equipo 3)  
**Metodología:** RAD — Desarrollo Rápido de Aplicaciones  
**Documento base:** Propuesta Técnica RAD — Parte 1 y Modelo de Datos Compartido (`shared/schema.sql`)  
**Versión:** 1.1 *(alineada al repositorio del proyecto)*  
**Fecha:** 4 de diciembre de 2026  

---

## 1. Resumen y alcance del módulo

El **Equipo 3** es responsable del **Módulo de Evaluaciones** del sistema de la feria tecnológica: registrar a los jueces (`evaluadores`), capturar las calificaciones que cada juez asigna a cada proyecto (`evaluaciones`), publicar un tablero de resultados con el puntaje final por proyecto y por categoría, y consultar los perfiles de integrantes activos para la emisión de constancias. Es el último eslabón del flujo integral:

> *Alta de alumno (Equipo 1) → Registro de proyecto (Equipo 2) → Evaluación por jueces (Equipo 3) → Consulta de resultados y constancias (Equipo 3).*

Este documento desarrolla, a partir de los acuerdos de la propuesta técnica y los contratos del repositorio (`shared/schema.sql`, `README.md`, `backend/` y `modulos/equipo-3-evaluaciones/`), todo lo que corresponde al Equipo 3: modelo de datos, reglas de negocio, requisitos, interfaces, trabajo por fases RAD, pruebas e integración con los Equipos 1 y 2.

### 1.1 Objetivos

- Permitir el registro y administración de evaluadores con su especialidad.
- Capturar calificaciones por proyecto de forma rápida durante la jornada del evento.
- Calcular automáticamente el puntaje final (promedio aritmético) por `id_proyecto`.
- Mostrar resultados consultables y filtrables por categoría, listos para premiación.
- Consultar participantes activos vía contrato del Equipo 1 para resultados y constancias, excluyendo bajas definitivas.
- Respetar sin excepciones el Modelo de Datos Compartido (`shared/schema.sql`) para integrar sin conflictos.

### 1.2 Alcance

| Dentro del alcance | Fuera del alcance |
| :--- | :--- |
| Alta, edición, consulta y baja lógica de evaluadores | Registro o edición de alumnos (Equipo 1) |
| Captura y corrección de calificaciones y observaciones | Registro o edición de proyectos y su categoría (Equipo 2) |
| Listado de proyectos a evaluar (lectura de datos del Equipo 2) | Definición del catálogo oficial de categorías (se acuerda en la Fase 1) |
| Cálculo de promedio, desempate y ranking por proyecto y categoría | Autenticación institucional y administración de la infraestructura de la base de datos central |
| Tablero de resultados con filtros y exportación (CSV/PDF) | Modificación directa de datos de participantes o proyectos |
| Consulta de integrantes activos del Equipo 1 para constancias (`GET /api/participantes/{matricula}`) | — |

> **Nota sobre el origen y ajustes del documento:** Las entidades base, llaves y reglas compartidas provienen de `docs/Propuesta_Tecnica_RAD.md` y `shared/schema.sql`. Respecto al borrador PDF original, en esta versión **1.1** se ajustaron los nombres de tablas a plural (`evaluadores`, `proyectos`, `participantes`), se adaptó el script SQL a **SQLite** (el motor actual del repositorio), se incorporó la integración de constancias con el Equipo 1 (`GET /api/participantes/{matricula}`), se corrigió la consulta de desempate y «Sin evaluar», y se documentaron los endpoints reales en `backend/routes/evaluaciones.py` y `modulos/equipo-3-evaluaciones/index.html`. Los elementos marcados como *propuesta del equipo* quedan sujetos a validación en la Fase 1.

---

## 2. Modelo de datos del Equipo 3

El equipo es propietario de la tabla maestra **`evaluadores`** y de la tabla puente **`evaluaciones`**. De los otros módulos solo consume llaves y campos de lectura mediante los contratos compartidos, sin duplicar información.

### 2.1 Diagrama entidad-relación

```mermaid
erDiagram
    participantes {
        VARCHAR matricula PK
        VARCHAR nombre_completo
        INT semestre
        VARCHAR grupo
        VARCHAR estatus
    }
    proyectos {
        INT id_proyecto PK
        TEXT titulo
        TEXT categoria
        TEXT descripcion
    }
    proyecto_participantes {
        INT id_proyecto PK,FK
        VARCHAR matricula PK,FK
    }
    evaluadores {
        INT id_evaluador PK
        TEXT nombre_evaluador
        TEXT especialidad
        VARCHAR estatus "Propuesta Eq.3"
    }
    evaluaciones {
        INT id_evaluacion PK
        INT id_proyecto FK
        INT id_evaluador FK
        REAL calificacion "0.0 - 100.0"
        TEXT observaciones
        DATETIME fecha_registro "Propuesta Eq.3"
        DATETIME fecha_actualizacion "Propuesta Eq.3"
    }

    participantes ||--o{ proyecto_participantes : "participa (1:N)"
    proyectos ||--o{ proyecto_participantes : "integra (1:N)"
    proyectos ||--o{ evaluaciones : "recibe (1:N)"
    evaluadores ||--o{ evaluaciones : "emite (1:N)"
```

- **Propiedad del Equipo 3:** `evaluadores`, `evaluaciones`.
- **Entidades de otros equipos (solo lectura / consumo de llaves):** `participantes` (Eq. 1), `proyectos` (Eq. 2), `proyecto_participantes` (puente Eq. 1–2) y catálogo de `categorias` (Eq. 2).

### 2.2 Entidad maestra: `evaluadores` (propiedad del Equipo 3)

| Campo | Tipo (`shared/schema.sql` / SQL) | Restricción | Descripción |
| :--- | :--- | :--- | :--- |
| `id_evaluador` | `INTEGER` / `INT` Auto | **PK**, `AUTOINCREMENT` | Identificador único del juez. |
| `nombre_evaluador` | `TEXT` / `VARCHAR(120)` | `NOT NULL` | Nombre completo del evaluador. |
| `especialidad` | `TEXT` / `VARCHAR(60)` | `NOT NULL` | Área de experiencia (alineada al catálogo de categorías). |
| `estatus` *(extensión propuesta)* | `VARCHAR(15)` | `NOT NULL DEFAULT 'ACTIVO'` | Baja lógica: `ACTIVO` / `INACTIVO` (propuesta del equipo, coherente con la regla 4 y mayúsculas del Equipo 1). |

> **Nota de compatibilidad:** En `shared/schema.sql` actual, la tabla `evaluadores` contiene `id_evaluador`, `nombre_evaluador` y `especialidad`. Si se aprueba en la Fase 1, se agregará la columna `estatus` al esquema compartido.

### 2.3 Tabla puente: `evaluaciones` (Proyecto – Evaluación)

| Campo | Tipo (`shared/schema.sql` / SQL) | Restricción | Descripción |
| :--- | :--- | :--- | :--- |
| `id_evaluacion` | `INTEGER` / `INT` Auto | **PK**, `AUTOINCREMENT` | Identificador único de la evaluación. |
| `id_proyecto` | `INTEGER` / `INT` | `NOT NULL`, **FK** a `proyectos(id_proyecto)` | Proyecto evaluado (del Equipo 2). |
| `id_evaluador` | `INTEGER` / `INT` | `NOT NULL`, **FK** a `evaluadores(id_evaluador)` | Juez que emite la calificación. |
| `calificacion` | `REAL` / `DECIMAL(4,1)` | `NOT NULL`, `CHECK (0.0 <= calificacion <= 100.0)` | Puntaje otorgado en la escala única. |
| `observaciones` | `TEXT` | Opcional (`NULL`) | Comentarios cualitativos del juez. |
| `fecha_registro` *(extensión propuesta)* | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` | Fecha/hora de captura inicial (trazabilidad). |
| `fecha_actualizacion` *(extensión propuesta)* | `DATETIME` | Opcional (`NULL`) | Fecha/hora de la última corrección (coherente con `RN-E2`). |

**Restricción recomendada:** clave única `UNIQUE (id_proyecto, id_evaluador)` para que un juez emita una sola calificación por proyecto (si se corrige, se actualiza el registro existente y se registra `fecha_actualizacion`). Debe confirmarse con los demás equipos en la Fase 1 al actualizar `shared/schema.sql`.

### 2.4 Datos que el Equipo 3 consume de otros módulos

| Origen | Entidad / Recurso | Campos consumidos | Uso en el módulo |
| :--- | :--- | :--- | :--- |
| **Equipo 2** | `proyectos` | `id_proyecto`, `titulo`, `categoria` *(y estatus si se incorpora)* | Lista de proyectos a evaluar y encabezados del tablero. |
| **Equipo 2** | Categorías | Lista cerrada compartida | Filtros y premiación por categoría. |
| **Equipo 1** | `participantes` (vía `proyecto_participantes` y `GET /api/participantes/{matricula}`) | `matricula`, `nombre_completo`, `semestre`, `grupo`, `estatus` | Consulta de integrantes para resultados y emisión de constancias (bloqueo `409` si `estatus` es `BAJA DEFINITIVA` / `DESHABILITADO`). |

El módulo **no** almacena nombres, semestres ni grupos de alumnos, ni títulos o descripciones de proyectos; solo referencia la llave `id_proyecto` y consulta los perfiles al momento de generar resultados o constancias.

### 2.5 Script SQL de referencia (SQLite, compatible con `shared/schema.sql`)

```sql
PRAGMA foreign_keys = ON;

-- Contrato base en shared/schema.sql + extensiones propuestas por el Equipo 3
CREATE TABLE IF NOT EXISTS evaluadores (
    id_evaluador     INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre_evaluador VARCHAR(120) NOT NULL,
    especialidad     VARCHAR(60)  NOT NULL,
    estatus          VARCHAR(15)  NOT NULL DEFAULT 'ACTIVO'
        CHECK (estatus IN ('ACTIVO', 'INACTIVO'))
);

CREATE TABLE IF NOT EXISTS evaluaciones (
    id_evaluacion       INTEGER PRIMARY KEY AUTOINCREMENT,
    id_proyecto         INTEGER NOT NULL,
    id_evaluador        INTEGER NOT NULL,
    calificacion        REAL    NOT NULL
        CHECK (calificacion BETWEEN 0.0 AND 100.0),
    observaciones       TEXT,
    fecha_registro      DATETIME DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME,
    FOREIGN KEY (id_proyecto)  REFERENCES proyectos(id_proyecto),
    FOREIGN KEY (id_evaluador) REFERENCES evaluadores(id_evaluador),
    UNIQUE (id_proyecto, id_evaluador)
);

-- 1) Ranking oficial por proyecto (solo proyectos evaluados, con desempate RN-E5)
SELECT p.id_proyecto,
       p.titulo,
       p.categoria,
       COUNT(e.id_evaluacion)         AS num_evaluaciones,
       ROUND(AVG(e.calificacion), 1)  AS puntaje_final
FROM proyectos p
INNER JOIN evaluaciones e ON e.id_proyecto = p.id_proyecto
GROUP BY p.id_proyecto, p.titulo, p.categoria
ORDER BY puntaje_final DESC, num_evaluaciones DESC, p.id_proyecto ASC;

-- 2) Tablero general incluyendo proyectos "Sin evaluar" (RN-E3)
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
GROUP BY p.id_proyecto, p.titulo, p.categoria
ORDER BY (COUNT(e.id_evaluacion) = 0) ASC, puntaje_final DESC, num_evaluaciones DESC;
```

> **Migración desde `shared/schema.sql` v1:** Si la base de datos `backend/feria.db` ya fue inicializada con `shared/schema.sql` sin `estatus` ni `fecha_registro`, estas columnas deben agregarse mediante `ALTER TABLE` o actualizando `shared/schema.sql` antes de la Fase 4.

---

## 3. Reglas de negocio aplicables al Equipo 3

De las reglas compartidas definidas en `Propuesta_Tecnica_RAD.md` y `README.md`, todas impactan al módulo:

| Regla compartida | Implementación en el Módulo de Evaluaciones |
| :--- | :--- |
| **1. Validación de existencia previa** | No aplica directamente para matrículas (es del Equipo 2), pero el módulo solo muestra proyectos válidos y evalúa únicamente `id_proyecto` existentes (FK). |
| **2. Perfil para constancias (Equipo 1)** | Al consultar integrantes para constancias (`GET /api/participantes/{matricula}`), solo se muestran/emiten para participantes con estatus `ACTIVO`; los de `BAJA DEFINITIVA` (`DESHABILITADO`) devuelven `409`. |
| **3. Estandarización de categorías** | Usa la misma lista cerrada que el Equipo 2 (p. ej. `Software`, `Robótica`, `IoT`, `Inteligencia Artificial`). Las categorías se leen de la lista compartida, nunca se escriben a mano; los filtros del tablero se alimentan de ella. |
| **4. Escala única y cálculo de resultados** | Escala de `0.0` a `100.0` con una decimal. Se rechaza todo valor fuera de rango o no numérico. El puntaje final = promedio aritmético de todas las evaluaciones registradas por los jueces asignados al proyecto. |
| **5. Integridad referencial en bajas** | Un evaluador con evaluaciones registradas no se elimina físicamente: se marca `estatus = 'INACTIVO'`. Además el módulo verifica que proyectos con evaluaciones no puedan eliminarse (la baja es lógica). |

### 3.1 Reglas internas adicionales (propuesta del equipo)

- **RN-E1:** Un evaluador `INACTIVO` no puede capturar nuevas calificaciones, pero sus evaluaciones previas se conservan y cuentan en el promedio.
- **RN-E2:** Un mismo evaluador califica una sola vez a cada proyecto; una corrección actualiza el registro existente y guarda `fecha_actualizacion` (manteniendo `fecha_registro` original).
- **RN-E3:** Un proyecto sin evaluaciones aparece como «Sin evaluar» y no entra en el ranking.
- **RN-E4:** Los proyectos inactivos/baja no se listan para evaluar, pero los ya evaluados permanecen en el historial.
- **RN-E5:** El empate en el puntaje final se desempata por mayor número de evaluaciones (`num_evaluaciones DESC`) y, de persistir, se marca como empate para decisión de los organizadores.
- **RN-E6:** La rúbrica (criterios y ponderación) se aprueba en la Fase 1; mientras no se defina, la calificación es un único valor global entre `0.0` y `100.0`.

### 3.2 Rúbrica sugerida (a validar en la Fase 1)

La propuesta base solo exige una escala única `0.0` a `100.0`. Para facilitar la captura se sugiere que el juez asigne la calificación global apoyándose en estos criterios orientativos:

| Criterio | Peso orientativo | Qué se observa |
| :--- | :--- | :--- |
| Innovación | 25 % | Originalidad de la idea y del enfoque. |
| Funcionamiento técnico | 30 % | Que el prototipo funcione y esté bien construido. |
| Impacto y utilidad | 20 % | Problema que resuelve y público beneficiado. |
| Presentación y dominio | 15 % | Claridad de la exposición y respuesta a preguntas. |
| Documentación | 10 % | Calidad del material de soporte. |

Si se adopta una rúbrica por criterios, el esquema deberá ampliarse con una tabla de detalle sin modificar los campos acordados de `evaluaciones`; `calificacion` seguiría siendo el total en escala `0.0` a `100.0`.

---

## 4. Requisitos del módulo

### 4.1 Requisitos funcionales

| ID | Requisito | Prioridad |
| :--- | :--- | :--- |
| **RF-01** | Registrar evaluadores (`nombre_evaluador` y `especialidad`). | Alta |
| **RF-02** | Editar, consultar y dar de baja lógica (`INACTIVO`) a evaluadores. | Alta |
| **RF-03** | Listar proyectos a evaluar con `id_proyecto`, `titulo` y `categoria` (datos del Equipo 2), con filtro por categoría. | Alta |
| **RF-04** | Capturar la calificación (`0.0–100.0`) y observaciones de un proyecto por parte de un evaluador activo. | Alta |
| **RF-05** | Validar rango, tipo de dato y duplicidad evaluador–proyecto antes de guardar. | Alta |
| **RF-06** | Corregir una calificación ya capturada actualizando el registro y su marca de tiempo. | Media |
| **RF-07** | Calcular el puntaje final por proyecto (promedio aritmético). | Alta |
| **RF-08** | Mostrar el tablero de resultados con ranking general y por categoría (incluyendo criterio de desempate). | Alta |
| **RF-09** | Consultar el detalle de evaluaciones de un proyecto (juez, calificación, observaciones). | Media |
| **RF-10** | Exportar los resultados (`CSV`/`PDF`) para la premiación. | Baja |
| **RF-11** | Indicar el avance de evaluación: proyectos sin evaluar y evaluaciones pendientes por juez. | Media |
| **RF-12** | Consultar integrantes activos del proyecto (`GET /api/participantes/{matricula}`) para resultados y constancias, excluyendo bajas definitivas (`409`). | Media |

### 4.2 Requisitos no funcionales

- **Rapidez de captura:** registrar una calificación en menos de 30 segundos y con pocos clics.
- **Integridad:** llaves y tipos de dato idénticos al Modelo Compartido (`shared/schema.sql`); validaciones tanto en cliente como en base de datos y API Flask.
- **Usabilidad:** formularios simples basados en `shared/styles.css`, utilizables en tablet, celular o laptop durante el evento.
- **Concurrencia:** varios jueces capturando a la vez sin perder ni duplicar registros.
- **Trazabilidad:** cada evaluación conserva evaluador, fecha de registro y última modificación.
- **Disponibilidad:** el tablero debe responder de forma fluida con el volumen esperado de la feria (decenas de proyectos y jueces).

### 4.3 Historias de usuario

| Rol | Historia | Criterio de aceptación |
| :--- | :--- | :--- |
| Organizador | Como organizador quiero registrar a los jueces para asignarles proyectos. | El juez aparece en la lista de evaluadores `ACTIVO`s. |
| Juez | Como juez quiero ver los proyectos de mi categoría para calificarlos. | Se listan `id_proyecto`, `titulo` y `categoria` del Equipo 2. |
| Juez | Como juez quiero capturar mi calificación y comentarios en una sola pantalla. | Se guarda en el rango válido (`0.0–100.0`) y muestra confirmación. |
| Organizador | Como organizador quiero ver el ranking por categoría para premiar. | El tablero muestra promedio, número de evaluaciones y posición. |
| Organizador | Como organizador quiero dar de baja a un juez sin perder sus evaluaciones. | El juez queda `INACTIVO` y sus calificaciones previas se conservan. |
| Organizador | Como organizador quiero consultar los integrantes activos de un proyecto ganador para emitir constancias. | Solo se listan participantes `ACTIVO`s; los de `BAJA DEFINITIVA` son bloqueados (`409`). |

---

## 5. Diseño de interfaces (prototipado rápido)

En la Fase 2 de RAD el equipo prepara maquetas funcionales sobre `modulos/equipo-3-evaluaciones/index.html` (usando `shared/styles.css`) y las valida con usuarios representativos (jueces y organizadores).

### 5.1 Flujo del evaluador

```mermaid
flowchart LR
    A["Alta de evaluador"] --> B["Selecciona proyecto"]
    B --> C["Captura calificación"]
    C --> D["Validación (0.0–100.0)"]
    D --> E["Guarda en evaluaciones"]
    E --> F["Promedio y ranking"]
```

### 5.2 Pantallas del módulo y endpoints asociados

| Código | Pantalla | Función | Implementación / API en el repositorio |
| :--- | :--- | :--- | :--- |
| **E3-01** | Gestión de evaluadores | Alta, edición, búsqueda y cambio de estatus (`ACTIVO`/`INACTIVO`). | `modulos/equipo-3-evaluaciones/index.html` · `GET/POST /api/evaluadores` |
| **E3-02** | Captura de calificación | Selección de evaluador y proyecto, calificación y observaciones. | `modulos/equipo-3-evaluaciones/index.html` · `POST/PUT /api/evaluaciones` |
| **E3-03** | Tablero de resultados | Ranking, promedio, filtros por categoría, exportación y constancias. | `modulos/equipo-3-evaluaciones/index.html` · `GET /api/resultados` |
| **E3-04** | Detalle de proyecto e integrantes | Evaluaciones individuales por juez y consulta de participantes para constancias. | `GET /api/evaluaciones?id_proyecto=...` · `GET /api/participantes/{matricula}` |
| **E3-05** | Avance de evaluación | Proyectos sin evaluar y pendientes por juez. | `GET /api/resultados?incluir_pendientes=true` |

### 5.3 Maquetas de las pantallas clave

#### Pantalla E3-02 · Captura de calificación

```text
+-----------------------------------------------------------------------+
| Pantalla E3-02 · Captura de calificación                              |
+-----------------------------------------------------------------------+
| Evaluador:     [ Dra. M. Ramírez — Inteligencia Artificial       v ]  |
| Proyecto:      [ #12 · Asistente de tutoría con IA               v ]  |
| Categoría:     Inteligencia Artificial (solo lectura)                 |
| Calificación:  [ 87.5 ]  escala 0.0 – 100.0                           |
| Observaciones: [ Buena demostración...                             ]  |
|                                                                       |
|   [ Guardar calificación ]    [ Limpiar / Cancelar ]                  |
+-----------------------------------------------------------------------+
```

#### Pantalla E3-03 · Tablero de resultados

```text
+-----------------------------------------------------------------------+
| Pantalla E3-03 · Tablero de resultados                                |
+-----------------------------------------------------------------------+
| Filtro categoría: [ Todas v ]   Estado evaluación: [ Evaluados v ]    |
|                                                                       |
| Pos. | Proyecto                     | Categoría               | Ev. | Prom. | Constancias |
| ---- | ---------------------------- | ----------------------- | --- | ----- | ----------- |
|  1   | Robot clasificador de res.   | Robótica                |  3  | 92.4  | [Consultar] |
|  2   | Asistente de tutoría con IA  | Inteligencia Artificial |  3  | 88.1  | [Consultar] |
|  3   | Monitor IoT de invernadero   | IoT                     |  2  | 85.0  | [Consultar] |
|  4   | App de gestión de tareas     | Software                |  3  | 79.7  | [Consultar] |
+-----------------------------------------------------------------------+
Datos ilustrativos. Promedio aritmético de las evaluaciones registradas por proyecto.
```

> **Criterios de diseño:** campos en el orden del flujo del juez, calificación con validación inmediata, categoría de solo lectura (proviene del Equipo 2 usando el catálogo cerrado exacto), mensajes de error claros (*«La calificación debe estar entre 0.0 y 100.0»*) y botones grandes para uso en tablet o móvil.

---

## 6. Plan de trabajo bajo las fases RAD

| Fase RAD | Actividades del Equipo 3 | Entregables |
| :--- | :--- | :--- |
| **1. Planificación de requisitos** *(sesión conjunta)* | Delimitar alcance con los organizadores; aprobar el catálogo oficial de categorías; definir la rúbrica y la escala `0–100`; acordar extensión de `shared/schema.sql` (`estatus` en `evaluadores`, `UNIQUE(id_proyecto, id_evaluador)` y marcas de tiempo). | Alcance aprobado, catálogo de categorías, rúbrica y acta de acuerdos. |
| **2. Diseño de usuario** *(prototipado rápido)* | Diseñar maquetas `E3-01` a `E3-05` sobre `modulos/equipo-3-evaluaciones/index.html`; validar formularios con jueces y organizadores; ajustar según retroalimentación. | Maquetas validadas y lista de ajustes. |
| **3. Construcción rápida** *(en paralelo)* | Implementar `backend/routes/evaluaciones.py` y conectar los formularios y tablero con datos de prueba en `shared/mock-data/` que respeten `shared/schema.sql`. | Módulo funcional con datos de prueba y endpoints REST en Flask. |
| **4. Transición / cutover** *(ensamblaje)* | Conectar al backend compartido (`backend/db.py`) junto con los Equipos 1 y 2; ejecutar la prueba de flujo completo; corregir incidencias; capacitar a jueces; liberar para la feria. | Módulo integrado, reporte de pruebas y guía de uso. |

### 6.1 Cronograma sugerido (propuesta del equipo)

| Semana | Actividad | Responsable sugerido |
| :--- | :--- | :--- |
| 1 | Fase 1: sesión conjunta, rúbrica, categorías y acuerdos de esquema | Todo el equipo |
| 2 | Fase 2: maquetas y validación con usuarios | Diseño / Análisis |
| 3–4 | Fase 3: base de datos, endpoints Flask, captura y tablero (iteraciones cortas) | Desarrollo / Datos |
| 5 | Fase 4: integración con Equipos 1 y 2, pruebas integrales | Todo el equipo |
| 6 | Capacitación, ajustes finales y liberación | Todo el equipo |

### 6.2 Roles sugeridos dentro del equipo

- **Líder / enlace de integración:** coordina acuerdos con los Equipos 1 y 2.
- **Diseño y experiencia de usuario:** maquetas y validación con jueces.
- **Desarrollo de captura:** formularios, validaciones en frontend y endpoints `POST`/`PUT`.
- **Datos y resultados:** modelo SQLite, consultas de promedio, desempate, ranking y tablero.
- **Calidad y pruebas:** casos de prueba y reporte de incidencias.

---

## 7. Estrategia de pruebas

Las pruebas se ejecutan en dos niveles: pruebas propias del módulo con datos de prueba (Fase 3) y pruebas integrales con los tres módulos conectados al backend compartido (Fase 4).

### 7.1 Casos de prueba del módulo (propuesta del equipo)

| ID | Caso | Entrada | Resultado esperado |
| :--- | :--- | :--- | :--- |
| **CP-01** | Alta de evaluador válido | Nombre y especialidad | Registro creado en `evaluadores` con `id_evaluador` automático y estatus `ACTIVO`. |
| **CP-02** | Calificación válida | `87.5` | Se guarda en `evaluaciones` y se confirma en pantalla. |
| **CP-03** | Calificación fuera de rango | `105` o `-3` | Rechazada con mensaje de error claro (`0.0–100.0`). |
| **CP-04** | Valor no numérico | `"ocho"` | Rechazada; el formulario no avanza. |
| **CP-05** | Evaluación duplicada | Mismo juez y mismo proyecto | Se rechaza o se ofrece actualizar el registro existente (`fecha_actualizacion`). |
| **CP-06** | Proyecto inexistente | `id_proyecto` no registrado | Rechazado por integridad referencial (FK). |
| **CP-07** | Promedio aritmético | Calificaciones `90`, `80` y `85` | Puntaje final = `85.0`. |
| **CP-08** | Proyecto sin evaluaciones | — | Aparece como «Sin evaluar», sin posición en el ranking. |
| **CP-09** | Baja de evaluador con evaluaciones | Solicitar baja | Pasa a `INACTIVO`; no se elimina físicamente; sus notas se conservan. |
| **CP-10** | Juez inactivo intenta capturar | Evaluador `INACTIVO` | El sistema bloquea la captura. |
| **CP-11** | Filtro por categoría | Categoría `"IoT"` | Muestra solo proyectos de `IoT` con su ranking. |
| **CP-12** | Capturas simultáneas | Varios jueces a la vez | Sin pérdida ni duplicación de registros. |
| **CP-13** | Desempate por número de evaluaciones | Proyecto A (`90.0`, 3 jueces) vs Proyecto B (`90.0`, 2 jueces) | Proyecto A aparece arriba por mayor número de evaluaciones; si igualan ambos, se marca empate (`RN-E5`). |
| **CP-14** | Consulta de constancia según estatus | Matrícula `ACTIVO` vs matrícula `BAJA DEFINITIVA` | `200` con perfil para `ACTIVO`; `409` sin emitir constancia para `BAJA DEFINITIVA`. |

### 7.2 Prueba de flujo completo (Fase 4)

| Paso | Acción | Módulo | Verificación |
| :--- | :--- | :--- | :--- |
| 1 | Alta de alumno con matrícula | Equipo 1 | El alumno queda registrado en `participantes` (`ACTIVO`). |
| 2 | Registro de proyecto y vinculación del alumno por matrícula | Equipo 2 | El proyecto se guarda en `proyectos` y se liga solo a matrículas activas en `proyecto_participantes`. |
| 3 | Evaluación del proyecto por varios jueces | Equipo 3 | Calificaciones guardadas en `evaluaciones` con `id_proyecto` e `id_evaluador` válidos. |
| 4 | Consulta de resultados y constancias | Equipo 3 | Promedio, desempate y ranking correctos; título y categoría coinciden con el Equipo 2 y perfiles activos con el Equipo 1. |

---

## 8. Integración con los Equipos 1 y 2

| Con | Qué recibe el Equipo 3 | Qué entrega | Acuerdo a respetar |
| :--- | :--- | :--- | :--- |
| **Equipo 2 (Proyectos)** | `id_proyecto`, `titulo` y `categoria` de proyectos activos. | Calificaciones y puntaje final por proyecto (`/api/resultados`). | Mismos nombres y tipos de `shared/schema.sql`; misma lista cerrada de categorías. *(Nota: en Fase 4 debe alinearse `modulos/equipo-2-proyectos/database.py`, que actualmente usa nombres en inglés `projects`/`categories` e IDs de texto `FT-2026-XXX`, con el esquema compartido `proyectos`).* |
| **Equipo 1 (Participantes)** | Perfil de integrantes activos vía `proyecto_participantes` y `GET /api/participantes/{matricula}` (`matricula`, `nombre_completo`, `semestre`, `grupo`, `estatus`). | — *(Solo lectura para resultados y constancias)* | No duplicar nombre, semestre ni grupo; bloquear emisión de constancia si la respuesta es `409` (`BAJA DEFINITIVA` / `DESHABILITADO`). |

### 8.1 Checklist de integración

- [ ] Nombres de tablas y atributos idénticos a los acordados en `shared/schema.sql` (`evaluadores`, `evaluaciones`, `proyectos`, `participantes`, `id_evaluador`, `id_evaluacion`, `calificacion`, `observaciones`).
- [ ] Tipos de dato alineados en SQLite: `INTEGER` auto para llaves, `REAL` (`DECIMAL(4,1)`) para calificación, `TEXT`/`VARCHAR` para textos.
- [ ] Catálogo de categorías compartido y aprobado en la Fase 1 (sin abreviaturas inconsistentes).
- [ ] Escala `0.0–100.0` confirmada por los tres equipos.
- [ ] Contrato `GET /api/participantes/{matricula}` probado con casos `200`, `404` y `409` (`BAJA DEFINITIVA`).
- [ ] Datos de prueba en `shared/mock-data/` respetando tipos y llaves foráneas antes del ensamblaje.
- [ ] Estatus lógico implementado en lugar de eliminación física (`INACTIVO` para evaluadores).

---

## 9. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
| :--- | :--- | :--- |
| Diferencias de nombres o tipos entre módulos (ej. prototipo local del Equipo 2 vs `shared/schema.sql`) | Falla al integrar en Fase 4 | Revisión cruzada del modelo en la Fase 1 y adaptación obligatoria al contrato `shared/schema.sql` y `/api/...` antes del cutover. |
| Categorías escritas de forma distinta | Filtros y premiación incorrectos | Lista cerrada compartida; sin captura libre ni abreviaturas en vistas. |
| Calificaciones capturadas con error | Resultados alterados | Validación de rango, confirmación visual y corrección con trazabilidad (`fecha_actualizacion`). |
| Criterios distintos entre jueces | Resultados poco comparables | Rúbrica común aprobada y breve inducción a los jueces. |
| Saturación durante el evento | Captura lenta | Formularios mínimos (`shared/styles.css`), pruebas de concurrencia y respaldo previo de `feria.db`. |
| Cambio de alcance tardío | Retrasos | Iteraciones cortas RAD y acuerdos documentados en la sesión conjunta. |

---

## 10. Entregables finales del Equipo 3

- Módulo de Evaluaciones integrado (`modulos/equipo-3-evaluaciones/index.html` + `backend/routes/evaluaciones.py`): registro de evaluadores, captura de calificaciones, consulta de constancias y tablero de resultados.
- Script de base de datos conforme al Modelo de Datos Compartido (`shared/schema.sql`) y maquetas validadas.
- Reporte de pruebas (`CP-01` a `CP-14` y flujo integral), guía breve de uso y acta de acuerdos de la Fase 1.
