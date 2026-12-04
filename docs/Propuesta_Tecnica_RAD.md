# Propuesta Técnica de Arquitectura e Integración

**Sistema de Gestión para Feria Tecnológica Universitaria**  
*Aplicación de la Metodología RAD (Desarrollo Rápido de Aplicaciones) y Modelo de Datos Compartido — Parte 1*

> **Objetivo del Documento:** Establecer los contratos de datos, reglas de negocio y dinámica de trabajo en paralelo entre los **3 equipos de desarrollo** (Módulo de Participantes, Módulo de Proyectos y Módulo de Evaluaciones) para garantizar que la integración final armonice sin conflictos técnicos antes del evento.

---

## 1. Modelo de Datos Compartido (Acuerdos entre Equipos)

En la metodología **RAD**, cuando distintos equipos construyen módulos simultáneamente durante la fase de *Construcción Rápida*, el éxito del ensamblaje depende de fijar previamente un **Modelo de Datos Compartido**. Todos los equipos deben respetar exactamente los mismos nombres de atributos, tipos de datos y llaves de relación.

### A. Catálogos y Tablas Maestras (Datos Base)

Cada equipo es propietario y responsable de alimentar su tabla maestra, exponiendo su llave primaria para que los demás módulos la consuman sin duplicar información:

| Entidad | Clave Primaria (PK) | Campos Compartidos | Tipo de Dato | Módulo Propietario |
| :--- | :--- | :--- | :--- | :--- |
| **Participante** | `matricula` | `nombre_completo`, `semestre`, `grupo` | Texto (`VARCHAR`), Entero (`INT`) | **Equipo 1** (Participantes) |
| **Proyecto** | `id_proyecto` | `titulo`, `categoria`, `descripcion` | Entero (`INT` Auto), Texto | **Equipo 2** (Proyectos) |
| **Evaluador** | `id_evaluador` | `nombre_evaluador`, `especialidad` | Entero (`INT` Auto), Texto | **Equipo 3** (Evaluaciones) |

### B. Tablas de Relación (Puentes de Integración)

Para vincular la información generada por cada equipo sin redundancia, se acuerdan dos estructuras intermedias:

* **Relación Participante – Proyecto (`proyecto_participantes`):** Permite que un proyecto integre a varios alumnos. Campos acordados: `id_proyecto` (FK) y `matricula` (FK).  
  *Acuerdo:* El Equipo 2 únicamente consulta la `matricula` validada por el Equipo 1; no solicita ni almacena nuevamente nombre, semestre o grupo.
* **Relación Proyecto – Evaluación (`evaluaciones`):** Registra la calificación emitida por un juez a un proyecto específico. Campos acordados: `id_evaluacion` (PK), `id_proyecto` (FK), `id_evaluador` (FK), `calificacion` (Decimal) y `observaciones`.  
  *Acuerdo:* El Equipo 3 consume `id_proyecto`, `titulo` y `categoria` del Equipo 2 para desplegar la lista de proyectos a evaluar y emitir los resultados finales.

---

## 2. Reglas de Negocio Compartidas (Contratos de Integración)

Para asegurar que los prototipos funcionen de manera uniforme al conectarse a la base de datos central, los tres equipos acuerdan aplicar las siguientes validaciones:

1. **Validación de Existencia Previa:** El Módulo 2 no permitirá vincular una `matricula` a un proyecto si dicho alumno no ha sido registrado previamente en el Módulo 1.
2. **Estandarización de Categorías:** Los Equipos 2 y 3 utilizarán exactamente la misma lista cerrada de categorías (por ejemplo: *Software, Robótica, IoT, Inteligencia Artificial*) para evitar errores tipográficos al filtrar y premiar proyectos por categoría.
3. **Escala Única y Cálculo de Resultados:** Se establece una escala numérica estandarizada (ej. `0.0` a `100.0` puntos). El puntaje final de cada `id_proyecto` corresponderá al promedio aritmético de todas las evaluaciones registradas por los jueces asignados.
4. **Integridad Referencial en Bajas:** Si un participante o proyecto solicita baja antes del evento, el sistema impedirá su eliminación física si ya cuenta con evaluaciones asociadas, empleando en su lugar un estado lógico (`estatus = activo / inactivo`).

---

## 3. Dinámica de Trabajo en 3 Equipos bajo Fases RAD

La ejecución del proyecto se organiza en cuatro fases iterativas y cortas propias del enfoque RAD:

* **Fase 1 — Planificación de Requisitos (Sesión Conjunta):** Los tres equipos se reúnen con los organizadores de la feria universitaria para delimitar el alcance, aprobar el catálogo oficial de categorías y definir la rúbrica de evaluación.
* **Fase 2 — Diseño de Usuario (Prototipado Rápido):** Cada equipo diseña las interfaces de su módulo (maquetas funcionales) priorizando rapidez de captura durante la jornada del evento, validando los formularios directamente con usuarios representativos.
* **Fase 3 — Construcción Rápida (Desarrollo en Paralelo):** Los equipos construyen sus módulos de manera simultánea utilizando datos de prueba que respeten estrictamente los tipos de datos acordados en la Sección 1:
  * *Equipo 1:* Altas, edición y consulta de alumnos por matrícula, semestre y grupo.
  * *Equipo 2:* Registro de proyectos, asignación de categoría y vinculación de integrantes mediante matrícula.
  * *Equipo 3:* Registro de evaluadores, captura de calificaciones por proyecto y tablero de consulta de resultados.
* **Fase 4 — Transición / Cutover (Ensamblaje y Pruebas Integrales):** Se conectan los tres módulos al repositorio de datos compartido, se ejecuta una prueba de flujo completo (*Alta de alumno → Registro de proyecto → Evaluación por jueces → Consulta de resultados*) y se libera el sistema para la feria tecnológica.

---

## 4. Referencia Visual de Interfaz (Propuesta General)

Como referencia visual para el estilo y distribución de pantallas del proyecto, se cuenta con la propuesta de interfaz en [WhatsApp Image 2026-12-04 at 8.56.08 AM.jpeg](./WhatsApp%20Image%202026-12-04%20at%208.56.08%20AM.jpeg), la cual ilustra la línea gráfica general (barra lateral oscura, tarjetas de resumen, tablas de consulta, modales de confirmación y reportes).
