# Especificación Técnica y Acuerdos de Integración — Equipo 1

**Módulo:** Gestión de Participantes (Alumnos)  
**Metodología:** Desarrollo Rápido de Aplicaciones (RAD)  
**Proyecto:** Sistema de Gestión para Feria Tecnológica Universitaria

---

## 1. Propósito del Módulo

El **Módulo de Participantes** actúa como la fuente única de verdad (*Single Source of Truth*) para la identidad académica de los alumnos inscritos en la feria tecnológica. Su objetivo es garantizar un registro ágil, evitar duplicidades y proveer datos validados en tiempo real a los demás módulos del sistema.

---

## 2. Estructura de Datos Oficial (`participantes`)

Esta es la estructura definitiva que el Equipo 1 administrará y pondrá a disposición de los Equipos 2 y 3:

| Atributo | Tipo de Dato | Restricciones | Descripción y Uso en el Sistema |
| :--- | :--- | :--- | :--- |
| `matricula` | `VARCHAR(12)` | **PK**, Único, No Nulo | Identificador oficial del alumno (normalizado a mayúsculas y sin espacios). |
| `nombre_completo` | `VARCHAR(120)` | No Nulo | Nombre(s) y apellidos del participante para registros y constancias. |
| `semestre` | `INT` | No Nulo (`1` a `9`) | Semestre actual que cursa el alumno. |
| `grupo` | `VARCHAR(10)` | No Nulo | Grupo académico estandarizado en mayúsculas (ej. `301`, `402-A`). |
| `estatus` | `VARCHAR(15)` | Default: `'ACTIVO'` | Estado del participante dentro del evento (`ACTIVO` o `DESHABILITADO`). |

*(Nota: En la actualización de la Parte 2 v2, el estado de baja se estandariza como `BAJA DEFINITIVA` y se añaden `fecha_baja` y `motivo_baja`.)*

---

## 3. Acuerdos de Integración Cerrados (Minuta de Reunión)

Con base en la coordinación entre los tres equipos, se establecen las siguientes reglas de operación e intercambio de datos:

### A. Integración con Equipo 2 (Módulo de Proyectos) — Búsqueda en Tiempo Real
* **Mecanismo acordado:** Validación y autocompletado dinámico por coincidencia (`autocomplete`).
* **Justificación:** Dado que el volumen esperado supera los 50 participantes, una lista desplegable estática resulta poco práctica. Cuando el Equipo 2 capture una matrícula o nombre, el Módulo 1 filtrará y devolverá únicamente las coincidencias activas en tiempo real.
* **Filtro de seguridad:** El servicio de búsqueda **excluirá automáticamente** a cualquier alumno cuyo `estatus` sea `DESHABILITADO` (o `BAJA DEFINITIVA`).

### B. Integración con Equipo 3 (Módulo de Evaluaciones) — Datos para Resultados y Constancias
* **Mecanismo acordado:** Entrega del perfil académico completo del participante.
* **Campos expuestos:** Al consultar los integrantes de un proyecto ganador o generar el reporte final, el Módulo 1 entregará: `matricula`, `nombre_completo`, `semestre` y `grupo`.

### C. Política de Bajas y Retiro Definitivo
* **Regla de negocio:** Si un alumno solicita retirarse de la feria (estando o no vinculado previamente a un proyecto), no se realizará un borrado físico de su registro para no romper la integridad histórica.
* **Efecto del cambio a `DESHABILITADO`:**
  1. Su estado cambia irreversiblemente a `DESHABILITADO` (actualizado a `BAJA DEFINITIVA` en Parte 2 v2).
  2. El sistema bloquea cualquier intento de volver a registrar esa misma `matricula` durante la edición actual de la feria (*"si se retira, se retira"*).
  3. Deja de aparecer en las sugerencias de búsqueda del Equipo 2.

---

## 4. Requerimientos Funcionales del Módulo 1 (Alcance del Prototipo)

1. **RF-01 Alta Rápida de Participante:** Formulario con validación inmediata de formato de matrícula, selección de semestre (`1-9`), captura de grupo y prevención de matrículas duplicadas o previamente deshabilitadas.
2. **RF-02 Buscador Inteligente en Tiempo Real:** Barra de filtrado instantáneo por matrícula, nombre, semestre o grupo para localizar participantes en segundos durante el evento.
3. **RF-03 Actualización de Datos Académicos:** Edición controlada de `nombre_completo`, `semestre` y `grupo` (la `matricula` permanece inmutable una vez creada).
4. **RF-04 Baja Definitiva (Deshabilitación):** Acción con confirmación explícita que cambia el estado del alumno a `DESHABILITADO`, dejando constancia visual de que no podrá reingresar al evento.

---

## 5. Lote de Datos de Prueba (Mock Data para Equipos 2 y 3)

Para que los Equipos 2 y 3 puedan desarrollar y probar sus interfaces en paralelo durante la fase de Construcción Rápida (RAD), el Equipo 1 entrega la siguiente muestra inicial:

```json
[
  { "matricula": "20240101", "nombre_completo": "Ana Sofía Martínez López", "semestre": 5, "grupo": "501", "estatus": "ACTIVO" },
  { "matricula": "20240102", "nombre_completo": "Carlos Eduardo Ramírez Ruiz", "semestre": 5, "grupo": "501", "estatus": "ACTIVO" },
  { "matricula": "20240115", "nombre_completo": "Valeria Gómez Hernández", "semestre": 7, "grupo": "702", "estatus": "ACTIVO" },
  { "matricula": "20240128", "nombre_completo": "Diego Armando Torres Silva", "semestre": 3, "grupo": "301", "estatus": "ACTIVO" },
  { "matricula": "20240140", "nombre_completo": "Fernanda Morales Castillo", "semestre": 7, "grupo": "701", "estatus": "DESHABILITADO" }
]
```

---

## 6. Siguiente Paso (Fase de Diseño de Usuario RAD)

Con este documento aprobado, el Equipo 1 procederá a construir el **Prototipo Funcional Interactivo** del Módulo de Participantes para validar la experiencia de captura, la búsqueda en tiempo real y el flujo de baja definitiva antes de conectar la base de datos central.
