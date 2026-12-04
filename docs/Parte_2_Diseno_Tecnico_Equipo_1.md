# Metodología RAD – Parte 2: Diseño Técnico, Interfaces y Pruebas (Equipo 1)

**Fecha:** 4 de diciembre de 2026  
**Módulo:** Gestión de Participantes (Alumnos)  
**Fase RAD:** Diseño de Usuario y Construcción

El **Módulo 1 (Gestión de Participantes)** es la fuente única de matrículas de la Feria Tecnológica: registra alumnos, permite consultarlos y controla las bajas definitivas. Los Equipos 2 (Proyectos) y 3 (Constancias) dependen de sus datos.

---

## 1. Contexto y alcance

**Fase RAD:** Diseño de Usuario y Construcción.

### Dentro del alcance
* Alta de participantes con validación en vivo.
* Directorio con búsqueda y filtros en tiempo real.
* Edición de datos académicos (la matrícula no se modifica).
* Baja definitiva sin posibilidad de reingreso en esta edición.
* Consulta de participantes para los Equipos 2 y 3.

### Fuera del alcance
* Registro de proyectos (Equipo 2).
* Emisión de constancias (Equipo 3).

---

## 2. Stack tecnológico: prototipo RAD vs. sistema real

El prototipo sirve para validar pantallas con el usuario; el sistema real es la propuesta para producción.

| Capa | Prototipo (RAD) | Sistema real (propuesta) | Justificación |
| :--- | :--- | :--- | :--- |
| **Control de versiones** | Git y GitHub, carpetas por módulo | Git y GitHub, ramas `main` y `develop` | Los 3 equipos trabajan en paralelo sin sobrescribirse. |
| **Entorno de desarrollo** | Visual Studio Code con Live Server | Visual Studio Code | Ligero y compatible con los lenguajes de los tres equipos. |
| **Frontend** | HTML5, CSS3 y JavaScript puro, responsivo | HTML5, CSS3 y JavaScript, o React/Vite | Valida formularios y búsquedas en laptop y celular el día del evento. |
| **Backend** | Servidor mock con JSON compartido | Node.js (Express) o Python (FastAPI), API REST | Expone endpoints para los Equipos 2 y 3. |
| **Base de datos** | Datos de prueba en JSON | PostgreSQL o MySQL | Integridad referencial (PK en `matricula`) y bloqueos por estatus. |

> **Nota sobre la integración en el prototipo:** `localStorage` es local a cada navegador y no permite que los Equipos 2 y 3 vean los mismos datos. Por eso el prototipo usa un servidor mock ligero (por ejemplo, `json-server`) que sirve un único archivo JSON a los tres equipos.

---

## 3. Modelo de datos y estados

Un participante tiene solo dos estados: **`ACTIVO`** y **`BAJA DEFINITIVA`**; estos nombres se usan igual en pantallas, API y pruebas. La baja es irreversible en esta edición.

| Campo | Tipo | Regla |
| :--- | :--- | :--- |
| `matricula` | texto, 8 dígitos | PK, obligatoria, única, inmutable, se guarda en mayúsculas |
| `nombre_completo` | texto, 3 a 100 caracteres | Obligatorio |
| `semestre` | entero, 1 a 9 | Obligatorio |
| `grupo` | texto, 1 a 5 caracteres | Obligatorio |
| `estatus` | `ACTIVO` o `BAJA DEFINITIVA` | Por defecto `ACTIVO` |
| `fecha_baja` | fecha | Solo se llena al dar de baja |
| `motivo_baja` | texto | Obligatorio al dar de baja |

---

## 4. Diseño de pantallas

Dos vistas adaptables a computadora y celular, que priorizan la velocidad de captura y la prevención de errores.

> **Referencia visual y propuestas de UI:** Las maquetas e imágenes de interfaz de este módulo se encuentran en [Pantallas Módulo Participantes (1).pdf](./Pantallas%20Módulo%20Participantes%20(1).pdf), que incluye:
> 1. **Página 1 — Registro de participantes:** Formulario de captura rápida con alerta de bloqueo de reingreso para matrículas en `BAJA DEFINITIVA`.
> 2. **Página 2 — Directorio de participantes:** Vista de tabla con contadores en vivo (`Total`, `Activos`, `Bajas`), buscador, filtro por estatus y acciones (`Editar · Dar de baja` / `Sin reingreso`).
> 3. **Página 3 — Modal de confirmación de baja definitiva:** Diálogo con advertencia irreversible y campo obligatorio `Motivo de la baja *`.

### Pantalla 1: Registro rápido de participantes
* **Campos:** Matrícula (PK), Nombre completo, Semestre (1° a 9°) y Grupo, todos obligatorios.
* **Botones:** Limpiar y Confirmar inscripción.
* La matrícula se valida al escribir y se normaliza a mayúsculas.
* Si la matrícula ya está inscrita, muestra: `"Esta matrícula ya está registrada como ACTIVA"`.
* Si tiene baja definitiva, muestra: `"Reingreso bloqueado: la matrícula 20240140 pertenece a un alumno con BAJA DEFINITIVA y no puede volver a inscribirse en esta edición"`. **El nombre del alumno no se muestra para proteger sus datos.**
* El botón **Confirmar** permanece deshabilitado mientras falte un campo obligatorio o la matrícula sea inválida.

### Pantalla 2: Directorio y control de bajas
* Encabezado con contadores calculados en vivo (total, activos, bajas), buscador por matrícula, nombre o grupo, y filtro por estatus.
* Ejemplo de encabezado: `Total 5 · Activos 4 · Bajas 1`.

| Matrícula | Nombre completo | Sem / Grupo | Estatus | Acción |
| :--- | :--- | :--- | :--- | :--- |
| `20240101` | Ana Sofía Martínez López | 5° / 501 | `ACTIVO` | Editar · Dar de baja |
| `20240102` | Carlos Ramírez Soto | 3° / 302 | `ACTIVO` | Editar · Dar de baja |
| `20240115` | Diego Hernández Ruiz | 7° / 701 | `ACTIVO` | Editar · Dar de baja |
| `20240128` | Valeria Torres Vega | 5° / 501 | `ACTIVO` | Editar · Dar de baja |
| `20240140` | Fernanda Morales Castillo | 7° / 701 | `BAJA DEFINITIVA` | Sin reingreso |

* **Editar** permite cambiar nombre, semestre y grupo; la matrícula aparece bloqueada.
* **Dar de baja** abre un modal que pide **motivo** y **confirmación explícita**, con el aviso `"Esta acción es irreversible"`.

### Criterios para celular
* Botones y áreas táctiles de al menos `44 × 44 px`.
* Campos de una columna a partir de `600 px` de ancho.
* En el directorio, cada fila se convierte en una tarjeta apilada en pantallas menores a `600 px`.
* El teclado numérico se activa en el campo de matrícula.

---

## 5. Contrato de API para los Equipos 2 y 3

Todas las respuestas son JSON. Los Equipos 2 y 3 solo consultan; únicamente el Equipo 1 escribe.

| Endpoint | Consumidor | Descripción | Respuesta |
| :--- | :--- | :--- | :--- |
| `GET /participantes?estatus=ACTIVO&q=texto` | Equipo 2 | Busca participantes activos para vincularlos a un proyecto. | `200` con lista (excluye `BAJA DEFINITIVA`) |
| `GET /participantes/{matricula}` | Equipo 3 | Devuelve el perfil de un participante. | `200`, `404` o `409` |
| `POST /participantes` | Equipo 1 | Registra un participante nuevo. | `201`, `400` o `409` |
| `PUT /participantes/{matricula}` | Equipo 1 | Edita nombre, semestre o grupo. | `200`, `404` o `409` |
| `POST /participantes/{matricula}/baja` | Equipo 1 | Da de baja definitiva. | `200` o `404` |

### Perfil devuelto (`200`)
```json
{
  "matricula": "20240101",
  "nombre_completo": "Ana Sofía Martínez López",
  "semestre": 5,
  "grupo": "501",
  "estatus": "ACTIVO"
}
```

### Códigos de error

| Código | Cuándo ocurre |
| :--- | :--- |
| `400` | Datos faltantes o con formato inválido. |
| `404` | La matrícula no existe. |
| `409` | Matrícula duplicada, o participante con `BAJA DEFINITIVA` (no se emite constancia ni se vincula a proyectos). |

---

## 6. Reglas de negocio, seguridad y auditoría

### Reglas de negocio
1. La matrícula es única, inmutable y se guarda en mayúsculas.
2. Todos los campos son obligatorios (no nulos).
3. Una matrícula con `BAJA DEFINITIVA` no puede volver a inscribirse en esta edición.
4. Solo los participantes `ACTIVO`s aparecen en las búsquedas del Equipo 2 y pueden recibir constancia del Equipo 3.

### Permisos

| Rol | Puede |
| :--- | :--- |
| **Organizador (Equipo 1)** | Registrar, editar y dar de baja |
| **Consulta (Equipos 2 y 3)** | Solo leer participantes |

### Auditoría
Cada alta, edición y baja guarda quién lo hizo, la fecha y hora, y el valor anterior. En una baja se registra además el **motivo**. Como la baja es irreversible, este registro es el único medio para revisar un error.

---

## 7. Casos de prueba

Son 16 casos: los 6 originales (`CP-01` a `CP-06`) y 10 nuevos que cubren validaciones, casos negativos y la integración con los Equipos 2 y 3.

| ID | Caso | Datos de entrada | Resultado esperado | Tipo |
| :--- | :--- | :--- | :--- | :--- |
| `CP-01` | Registro exitoso | Matrícula `20250110`, Luis Pérez, 3°, grupo `302` | Guarda con estatus `ACTIVO` y lo muestra en el directorio. | Funcional |
| `CP-02` | Matrícula duplicada | Matrícula activa `20240101` | Alerta de alumno ya inscrito; no duplica el registro. | Validación |
| `CP-03` | Búsqueda en tiempo real | Texto `"501"` o `"Ana"` | Filtra al instante y muestra solo las coincidencias. | Usabilidad |
| `CP-04` | Baja definitiva y bloqueo | Dar de baja `20240102` y volver a registrarla | Cambia a `BAJA DEFINITIVA` y bloquea el formulario. | Regla de negocio |
| `CP-05` | Equipo 2 consulta una baja | Búsqueda de `20240140` (`BAJA DEFINITIVA`) | El buscador la excluye; no se puede vincular a un proyecto. | Integración |
| `CP-06` | Equipo 3 consulta un activo | `GET` de `20240101` | `200` con `matricula`, `nombre_completo`, `semestre` y `grupo`. | Integración |
| `CP-07` | Campos vacíos | Formulario con algún campo obligatorio sin llenar | El botón Confirmar permanece deshabilitado. | Validación |
| `CP-08` | Matrícula con formato inválido | `"2024A1"` o `"123"` | Muestra error de formato y no permite enviar. | Validación |
| `CP-09` | Semestre fuera de rango | Semestre `0` o `10` | Rechaza el valor; solo se aceptan `1` a `9`. | Validación |
| `CP-10` | Normalización a mayúsculas | Matrícula con letras en minúscula | Se convierte automáticamente a mayúsculas. | Funcional |
| `CP-11` | Edición con matrícula inmutable | Editar nombre y grupo de `20240101` | Guarda los cambios; el campo matrícula aparece bloqueado. | Funcional |
| `CP-12` | Baja sin motivo | Confirmar la baja sin escribir motivo | No procede hasta capturar el motivo. | Regla de negocio |
| `CP-13` | Equipo 3 consulta una baja | `GET` de `20240140` | `409`; no se emite constancia. | Integración |
| `CP-14` | Matrícula inexistente | `GET` de `99999999` | `404` con mensaje claro. | Integración |
| `CP-15` | Permisos de solo lectura | Equipo 2 o 3 intenta `POST`, `PUT` o baja | Se rechaza la operación. | Seguridad |
| `CP-16` | Directorio en celular | Pantalla menor a `600 px` | Las filas se muestran como tarjetas apiladas, sin scroll horizontal. | Usabilidad |
