/**
 * prototipos/evaluaciones/app.js — Lógica completa del Módulo de Evaluaciones y Resultados.
 * Implementa E3-01 a E3-05, reglas RN-E1 a RN-E6, rúbrica sugerida, desempate, consulta de constancias
 * (contrato de Participantes) y sincronización dual (Flask API / localStorage) con el estilo compartido del repositorio.
 */

const API_BASE = "http://127.0.0.1:5000/api";
const STORAGE_KEY = "feriatech_evaluaciones_state_v1";

const CATEGORIAS_OFICIALES = [
  "Software",
  "Robótica",
  "IoT",
  "Inteligencia Artificial"
];

const RUBRICA_CRITERIOS = [
  { id: "innovacion", nombre: "Innovación", peso: 0.25, desc: "Originalidad de la idea y del enfoque." },
  { id: "funcionamiento", nombre: "Funcionamiento técnico", peso: 0.30, desc: "Que el prototipo funcione y esté bien construido." },
  { id: "impacto", nombre: "Impacto y utilidad", peso: 0.20, desc: "Problema que resuelve y público beneficiado." },
  { id: "presentacion", nombre: "Presentación y dominio", peso: 0.15, desc: "Claridad de la exposición y respuesta a preguntas." },
  { id: "documentacion", nombre: "Documentación", peso: 0.10, desc: "Calidad del material de soporte." }
];

function createSeedState() {
  return {
    participantes: [
      { matricula: "20240101", nombre_completo: "Ana Sofía Martínez López", semestre: 5, grupo: "501", estatus: "ACTIVO" },
      { matricula: "20240102", nombre_completo: "Carlos Eduardo Ramírez Ruiz", semestre: 5, grupo: "501", estatus: "ACTIVO" },
      { matricula: "20240115", nombre_completo: "Valeria Gómez Hernández", semestre: 7, grupo: "702", estatus: "ACTIVO" },
      { matricula: "20240128", nombre_completo: "Diego Armando Torres Silva", semestre: 3, grupo: "301", estatus: "ACTIVO" },
      { matricula: "20240140", nombre_completo: "Fernanda Morales Castillo", semestre: 7, grupo: "701", estatus: "BAJA DEFINITIVA" }
    ],
    proyectos: [
      { id_proyecto: 1, titulo: "Robot clasificador de residuos", categoria: "Robótica", descripcion: "Prototipo autónomo con sensores para separación de reciclables.", estatus: "ACTIVO", integrantes: ["20240101", "20240102"] },
      { id_proyecto: 2, titulo: "Asistente de tutoría con IA", categoria: "Inteligencia Artificial", descripcion: "Sistema conversacional de apoyo académico universitario.", estatus: "ACTIVO", integrantes: ["20240115", "20240140"] },
      { id_proyecto: 3, titulo: "Monitor IoT de invernadero", categoria: "IoT", descripcion: "Red de sensores de humedad y temperatura con alertas en tiempo real.", estatus: "ACTIVO", integrantes: ["20240128"] },
      { id_proyecto: 4, titulo: "App de gestión de tareas", categoria: "Software", descripcion: "Plataforma web colaborativa para organización de equipos estudiantiles.", estatus: "ACTIVO", integrantes: ["20240101", "20240128"] },
      { id_proyecto: 5, titulo: "Brazo robótico educativo", categoria: "Robótica", descripcion: "Brazo articulado controlado por microcontrolador para prácticas de laboratorio.", estatus: "ACTIVO", integrantes: ["20240102", "20240115"] },
      { id_proyecto: 6, titulo: "Laboratorio virtual de física", categoria: "Software", descripcion: "Simulador retirado antes del evento (conserva historial).", estatus: "INACTIVO", integrantes: ["20240101"] }
    ],
    evaluadores: [
      { id_evaluador: 1, nombre_evaluador: "Dra. M. Ramírez", especialidad: "Inteligencia Artificial", estatus: "ACTIVO" },
      { id_evaluador: 2, nombre_evaluador: "Ing. Carlos Ruiz", especialidad: "Software", estatus: "ACTIVO" },
      { id_evaluador: 3, nombre_evaluador: "Mtro. Pablo Ortiz", especialidad: "IoT", estatus: "ACTIVO" },
      { id_evaluador: 4, nombre_evaluador: "Dra. Elena Soto", especialidad: "Robótica", estatus: "ACTIVO" },
      { id_evaluador: 5, nombre_evaluador: "Lic. Jorge Luna", especialidad: "Software", estatus: "INACTIVO" }
    ],
    evaluaciones: [
      { id_evaluacion: 1, id_proyecto: 1, id_evaluador: 4, calificacion: 94.0, observaciones: "Excelente construcción mecánica y precisión de clasificación.", fecha_registro: "2026-12-04 09:15", fecha_actualizacion: null },
      { id_evaluacion: 2, id_proyecto: 1, id_evaluador: 1, calificacion: 92.2, observaciones: "Buen modelo de visión y respuesta rápida.", fecha_registro: "2026-12-04 09:30", fecha_actualizacion: null },
      { id_evaluacion: 3, id_proyecto: 1, id_evaluador: 3, calificacion: 91.0, observaciones: "Buena integración de actuadores.", fecha_registro: "2026-12-04 09:42", fecha_actualizacion: null },
      { id_evaluacion: 4, id_proyecto: 2, id_evaluador: 1, calificacion: 90.0, observaciones: "Arquitectura sólida y dominio técnico del equipo.", fecha_registro: "2026-12-04 10:05", fecha_actualizacion: null },
      { id_evaluacion: 5, id_proyecto: 2, id_evaluador: 2, calificacion: 87.5, observaciones: "Interfaz clara; buena demostración en vivo.", fecha_registro: "2026-12-04 10:18", fecha_actualizacion: null },
      { id_evaluacion: 6, id_proyecto: 2, id_evaluador: 4, calificacion: 86.8, observaciones: "Documentación completa.", fecha_registro: "2026-12-04 10:30", fecha_actualizacion: null },
      { id_evaluacion: 7, id_proyecto: 4, id_evaluador: 2, calificacion: 88.0, observaciones: "Flujo intuitivo y responsive en móvil.", fecha_registro: "2026-12-04 10:40", fecha_actualizacion: null },
      { id_evaluacion: 8, id_proyecto: 4, id_evaluador: 5, calificacion: 82.0, observaciones: "Evaluación previa a baja del juez (RN-E1).", fecha_registro: "2026-12-04 10:50", fecha_actualizacion: null },
      { id_evaluacion: 9, id_proyecto: 4, id_evaluador: 1, calificacion: 85.0, observaciones: "Buena estructura de datos.", fecha_registro: "2026-12-04 11:02", fecha_actualizacion: null },
      { id_evaluacion: 10, id_proyecto: 3, id_evaluador: 3, calificacion: 86.0, observaciones: "Telemetría estable y bajo consumo.", fecha_registro: "2026-12-04 11:15", fecha_actualizacion: null },
      { id_evaluacion: 11, id_proyecto: 3, id_evaluador: 2, calificacion: 84.0, observaciones: "Tablero limpio; falta exportar historial.", fecha_registro: "2026-12-04 11:25", fecha_actualizacion: null },
      { id_evaluacion: 12, id_proyecto: 6, id_evaluador: 2, calificacion: 79.5, observaciones: "Proyecto retirado antes del cierre; conservado en historial (RN-E4).", fecha_registro: "2026-12-03 16:00", fecha_actualizacion: null }
    ]
  };
}

let state = loadLocalState();
let apiOnline = false;
let currentTab = "general";
let filters = {
  evalSearch: "",
  evalEsp: "Todas",
  evalStatus: "Todos",
  resSearch: "",
  resCat: "Todas",
  resEstado: "Todos"
};
let captureDraft = {
  id_evaluador: "",
  id_proyecto: ""
};
let pendingConfirmAction = null;

function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.evaluadores) || !Array.isArray(parsed.evaluaciones)) {
      return createSeedState();
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

function saveLocalState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function nowStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "E3";
}

function showToast(msg, type = "info") {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.setAttribute("role", "status");
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function getEvaluador(id) {
  return state.evaluadores.find((ev) => Number(ev.id_evaluador) === Number(id));
}

function getProyecto(id) {
  return state.proyectos.find((p) => Number(p.id_proyecto) === Number(id));
}

/**
 * Calcula promedio aritmético, conteo de evaluaciones, desempate (RN-E5) y estado "Sin evaluar" (RN-E3).
 */
function computeResultados(includeInactiveProjects = false) {
  const proyectosBase = includeInactiveProjects
    ? state.proyectos
    : state.proyectos.filter((p) => (p.estatus || "ACTIVO") === "ACTIVO");

  const rows = proyectosBase.map((p) => {
    const evals = state.evaluaciones.filter((e) => Number(e.id_proyecto) === Number(p.id_proyecto));
    const count = evals.length;
    const avg = count > 0
      ? Number((evals.reduce((acc, item) => acc + Number(item.calificacion), 0) / count).toFixed(1))
      : null;

    return {
      ...p,
      evals,
      num_evaluaciones: count,
      puntaje_final: avg,
      estado_evaluacion: count > 0 ? "Evaluado" : "Sin evaluar"
    };
  });

  const evaluated = rows
    .filter((r) => r.num_evaluaciones > 0)
    .sort((a, b) => (b.puntaje_final - a.puntaje_final)
      || (b.num_evaluaciones - a.num_evaluaciones)
      || (a.id_proyecto - b.id_proyecto));

  let pos = 1;
  evaluated.forEach((item, idx) => {
    const prev = idx > 0 ? evaluated[idx - 1] : null;
    const next = idx < evaluated.length - 1 ? evaluated[idx + 1] : null;
    const sameAsPrev = prev && prev.puntaje_final === item.puntaje_final && prev.num_evaluaciones === item.num_evaluaciones;
    const sameAsNext = next && next.puntaje_final === item.puntaje_final && next.num_evaluaciones === item.num_evaluaciones;

    item.posicion = sameAsPrev ? prev.posicion : pos;
    item.empate_total = Boolean(sameAsPrev || sameAsNext);
    pos += 1;
  });

  const pending = rows
    .filter((r) => r.num_evaluaciones === 0)
    .map((item) => ({ ...item, posicion: null, empate_total: false }));

  return [...evaluated, ...pending];
}

async function apiRequest(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      signal: controller.signal
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: {} };
  } finally {
    clearTimeout(timer);
  }
}

async function syncWithBackend() {
  const dot = document.getElementById("api-dot");
  const label = document.getElementById("api-label");
  const detail = document.getElementById("api-detail");
  const modeBadge = document.getElementById("mode-badge");

  const health = await apiRequest("/health");
  if (health.ok) {
    apiOnline = true;
    dot.className = "status-dot online";
    label.textContent = "API conectada";
    detail.textContent = "Flask activo en :5000";
    modeBadge.textContent = "API + SQLite";

    const [evRes, evalRes] = await Promise.all([
      apiRequest("/evaluadores?incluir_inactivos=true"),
      apiRequest("/evaluaciones")
    ]);
    if (evRes.ok && Array.isArray(evRes.data?.datos) && evRes.data.datos.length > 0) {
      state.evaluadores = evRes.data.datos;
    }
    if (evalRes.ok && Array.isArray(evalRes.data?.datos) && evalRes.data.datos.length > 0) {
      state.evaluaciones = evalRes.data.datos;
    }
    saveLocalState();
    renderAll();
  } else {
    apiOnline = false;
    dot.className = "status-dot offline";
    label.textContent = "Modo local";
    detail.textContent = "Datos de prueba";
    modeBadge.textContent = "Modo local";
  }
}

function setTab(tabName, options = {}) {
  currentTab = tabName;
  if (options.id_proyecto) captureDraft.id_proyecto = String(options.id_proyecto);
  if (options.id_evaluador) captureDraft.id_evaluador = String(options.id_evaluador);

  document.querySelectorAll("#module-tabs [data-tab]").forEach((btn) => {
    btn.className = btn.dataset.tab === tabName ? "btn primary" : "btn";
  });
  renderAll();
}

function renderAll() {
  renderKPIs();
  const container = document.getElementById("app-view");
  const views = {
    general: renderGeneral,
    evaluadores: renderEvaluadoresPage,
    resultados: renderResultadosPage,
    avance: renderAvancePage
  };
  (views[currentTab] || renderGeneral)(container);
}

function renderKPIs() {
  const resultados = computeResultados(false);
  const evaluadoresActivos = state.evaluadores.filter((e) => e.estatus === "ACTIVO").length;
  const evaluados = resultados.filter((r) => r.num_evaluaciones > 0);
  const sinEvaluar = resultados.filter((r) => r.num_evaluaciones === 0).length;
  const promedio = evaluados.length
    ? (evaluados.reduce((acc, r) => acc + r.puntaje_final, 0) / evaluados.length).toFixed(1)
    : "—";

  document.getElementById("kpi-section").innerHTML = `
    <div class="stats">
      <article class="card stat">
        <div>
          <small>Evaluadores activos</small>
          <strong>${evaluadoresActivos}</strong>
        </div>
        <div class="badge-icon purple" aria-hidden="true">♙</div>
      </article>
      <article class="card stat">
        <div>
          <small>Proyectos evaluados</small>
          <strong>${evaluados.length}</strong>
        </div>
        <div class="badge-icon blue" aria-hidden="true">▤</div>
      </article>
      <article class="card stat">
        <div>
          <small>Promedio general</small>
          <strong>${promedio}</strong>
        </div>
        <div class="badge-icon green" aria-hidden="true">★</div>
      </article>
      <article class="card stat">
        <div>
          <small>Sin evaluar (RN-E3)</small>
          <strong>${sinEvaluar}</strong>
        </div>
        <div class="badge-icon orange" aria-hidden="true">✓</div>
      </article>
    </div>
  `;
}

/* ============================================================
   BLOQUES REUTILIZABLES: CAPTURA (E3-02) Y TABLERO (E3-03)
   ============================================================ */
function buildCapturaCardMarkup() {
  const evaluadoresActivos = state.evaluadores.filter((e) => e.estatus === "ACTIVO");
  const proyectosActivos = state.proyectos.filter((p) => (p.estatus || "ACTIVO") === "ACTIVO");
  const selectedProy = captureDraft.id_proyecto ? getProyecto(captureDraft.id_proyecto) : null;
  const existingEval = captureDraft.id_evaluador && captureDraft.id_proyecto
    ? state.evaluaciones.find(
      (e) => Number(e.id_proyecto) === Number(captureDraft.id_proyecto)
        && Number(e.id_evaluador) === Number(captureDraft.id_evaluador)
    )
    : null;

  return `
    <section class="card" aria-labelledby="captura-eval-title">
      <div class="card-title">
        <h2 id="captura-eval-title">${existingEval ? "Corregir calificación (E3-02)" : "Capturar evaluación (E3-02)"}</h2>
        <span class="pill">${existingEval ? "PUT /api/evaluaciones" : "POST /api/evaluaciones"}</span>
      </div>

      <form id="form-evaluacion" novalidate>
        <div class="form-grid">
          <div class="field">
            <label for="id_proyecto">Proyecto activo *</label>
            <select id="id_proyecto" name="id_proyecto" required>
              <option value="">Selecciona un proyecto</option>
              ${proyectosActivos.map((p) => `
                <option value="${p.id_proyecto}" ${String(p.id_proyecto) === String(captureDraft.id_proyecto) ? "selected" : ""}>
                  #${p.id_proyecto} — ${esc(p.titulo)}
                </option>
              `).join("")}
            </select>
          </div>

          <div class="field">
            <label for="id_evaluador">Evaluador activo (RN-E1) *</label>
            <select id="id_evaluador" name="id_evaluador" required>
              <option value="">Selecciona un juez</option>
              ${evaluadoresActivos.map((ev) => `
                <option value="${ev.id_evaluador}" ${String(ev.id_evaluador) === String(captureDraft.id_evaluador) ? "selected" : ""}>
                  ${esc(ev.nombre_evaluador)} — ${esc(ev.especialidad)}
                </option>
              `).join("")}
            </select>
          </div>

          <div class="field">
            <label for="cap_categoria">Categoría (solo lectura)</label>
            <input id="cap_categoria" type="text" value="${esc(selectedProy ? selectedProy.categoria : "Selecciona un proyecto")}" readonly>
          </div>

          <div class="field">
            <label for="calificacion">Calificación (0.0 a 100.0) *</label>
            <input id="calificacion" name="calificacion" type="text" inputmode="decimal" placeholder="Ej. 94.5" value="${existingEval ? existingEval.calificacion : ""}" required>
          </div>

          ${existingEval ? `
            <div class="warn-box span-2" role="status">
              <strong>Evaluación previa detectada (RN-E2 / CP-05):</strong> Calificación actual <b>${existingEval.calificacion}</b> (${esc(existingEval.fecha_registro)}). Al guardar se actualizará el registro conservando la fecha de modificación.
            </div>
          ` : ""}

          <div class="span-2">
            <details class="rubric-box">
              <summary>
                <span>Rúbrica sugerida (Fase 1 · calculadora orientativa)</span>
                <span class="pill" id="rubric-preview">Ponderado: 85.0</span>
              </summary>
              <div class="rubric-rows">
                ${RUBRICA_CRITERIOS.map((c) => `
                  <div class="rubric-row">
                    <div>
                      <strong>${esc(c.nombre)} (${Math.round(c.peso * 100)}%)</strong>
                      <small>${esc(c.desc)}</small>
                    </div>
                    <input type="range" min="0" max="100" step="1" value="85" data-rubric-id="${c.id}" data-weight="${c.peso}" aria-label="${esc(c.nombre)}">
                    <span class="rubric-score" id="score-${c.id}">85</span>
                  </div>
                `).join("")}
                <div class="actions" style="justify-content: flex-end;">
                  <button type="button" class="btn sm primary" id="btn-apply-rubric">Aplicar a calificación</button>
                </div>
              </div>
            </details>
          </div>

          <div class="field span-2">
            <label for="observaciones">Observaciones</label>
            <textarea id="observaciones" name="observaciones" placeholder="Comentarios técnicos de la rúbrica de evaluación...">${existingEval ? esc(existingEval.observaciones || "") : ""}</textarea>
          </div>
        </div>

        <div id="cap-error" class="alert-box" style="margin-block-start: 12px;" hidden></div>

        <div class="actions" style="margin-block-start: 16px;">
          <button type="button" class="btn" id="btn-cap-clear">Limpiar</button>
          <button type="submit" class="btn primary">${existingEval ? "Actualizar calificación" : "Guardar calificación"}</button>
        </div>
      </form>
    </section>
  `;
}

function bindCapturaEvents(scope) {
  const selProy = document.getElementById("id_proyecto");
  const selEval = document.getElementById("id_evaluador");
  const calInput = document.getElementById("calificacion");
  const errorBox = document.getElementById("cap-error");
  if (!selProy || !selEval) return;

  selProy.addEventListener("change", () => {
    captureDraft.id_proyecto = selProy.value;
    renderAll();
  });

  selEval.addEventListener("change", () => {
    captureDraft.id_evaluador = selEval.value;
    renderAll();
  });

  function updateRubric() {
    let total = 0;
    scope.querySelectorAll("[data-rubric-id]").forEach((slider) => {
      const val = Number(slider.value);
      total += val * Number(slider.dataset.weight);
      const out = document.getElementById(`score-${slider.dataset.rubricId}`);
      if (out) out.textContent = String(val);
    });
    const weighted = total.toFixed(1);
    document.getElementById("rubric-preview").textContent = `Ponderado: ${weighted}`;
    return weighted;
  }

  scope.querySelectorAll("[data-rubric-id]").forEach((s) => s.addEventListener("input", updateRubric));

  document.getElementById("btn-apply-rubric")?.addEventListener("click", () => {
    calInput.value = updateRubric();
    errorBox.hidden = true;
  });

  document.getElementById("btn-cap-clear")?.addEventListener("click", () => {
    captureDraft = { id_evaluador: "", id_proyecto: "" };
    renderAll();
  });

  document.getElementById("form-evaluacion").addEventListener("submit", async (e) => {
    e.preventDefault();
    errorBox.hidden = true;

    const idProyecto = Number(selProy.value);
    const idEvaluador = Number(selEval.value);
    const rawCal = calInput.value.trim().replace(",", ".");
    const observaciones = document.getElementById("observaciones").value.trim();

    if (!idProyecto || !idEvaluador) {
      errorBox.textContent = "Selecciona un proyecto activo y un evaluador activo.";
      errorBox.hidden = false;
      return;
    }

    const juez = getEvaluador(idEvaluador);
    if (!juez || juez.estatus !== "ACTIVO") {
      errorBox.textContent = "El evaluador seleccionado está INACTIVO y no puede capturar calificaciones (RN-E1 / CP-10).";
      errorBox.hidden = false;
      return;
    }

    const proy = getProyecto(idProyecto);
    if (!proy || (proy.estatus || "ACTIVO") !== "ACTIVO") {
      errorBox.textContent = "El proyecto no existe o está inactivo (RN-E4 / CP-06).";
      errorBox.hidden = false;
      return;
    }

    if (!/^-?\d+(\.\d+)?$/.test(rawCal)) {
      errorBox.textContent = "Valor no numérico rechazado. Ingresa una calificación entre 0.0 y 100.0 (CP-04).";
      errorBox.hidden = false;
      return;
    }

    const numCal = Number(rawCal);
    if (Number.isNaN(numCal) || numCal < 0 || numCal > 100) {
      errorBox.textContent = "La calificación debe estar entre 0.0 y 100.0 (CP-03).";
      errorBox.hidden = false;
      return;
    }

    const calFinal = Number(numCal.toFixed(1));
    const idx = state.evaluaciones.findIndex(
      (ev) => Number(ev.id_proyecto) === idProyecto && Number(ev.id_evaluador) === idEvaluador
    );

    let savedEval = null;
    if (apiOnline) {
      const resp = await apiRequest("/evaluaciones", {
        method: idx >= 0 ? "PUT" : "POST",
        body: JSON.stringify({ id_proyecto: idProyecto, id_evaluador: idEvaluador, calificacion: calFinal, observaciones })
      });
      if (!resp.ok && resp.status !== 0) {
        errorBox.textContent = resp.data?.error || "Error al guardar en la API.";
        errorBox.hidden = false;
        return;
      }
      savedEval = resp.data?.dato || null;
    }

    const stamp = nowStamp();
    if (idx >= 0) {
      state.evaluaciones[idx] = savedEval || {
        ...state.evaluaciones[idx],
        calificacion: calFinal,
        observaciones,
        fecha_actualizacion: stamp
      };
      showToast(`Calificación actualizada a ${calFinal.toFixed(1)} (RN-E2).`, "success");
    } else {
      const nextId = Math.max(0, ...state.evaluaciones.map((x) => Number(x.id_evaluacion) || 0)) + 1;
      state.evaluaciones.push(savedEval || {
        id_evaluacion: nextId,
        id_proyecto: idProyecto,
        id_evaluador: idEvaluador,
        calificacion: calFinal,
        observaciones,
        fecha_registro: stamp,
        fecha_actualizacion: null
      });
      showToast(`Calificación ${calFinal.toFixed(1)} guardada (CP-02).`, "success");
    }

    saveLocalState();
    renderAll();
  });
}

function getFilteredResultados() {
  const all = computeResultados(false);
  const q = filters.resSearch.trim().toLowerCase();
  return all.filter((r) => {
    const matchText = !q || `${r.titulo} ${r.id_proyecto} ${r.categoria}`.toLowerCase().includes(q);
    const matchCat = filters.resCat === "Todas" || r.categoria === filters.resCat;
    const matchEstado = filters.resEstado === "Todos"
      || (filters.resEstado === "Evaluados" && r.num_evaluaciones > 0)
      || (filters.resEstado === "Sin evaluar" && r.num_evaluaciones === 0);
    return matchText && matchCat && matchEstado;
  });
}

function buildResultadosCardMarkup() {
  const rows = getFilteredResultados();

  return `
    <section class="card" aria-labelledby="resultados-title">
      <div class="card-title">
        <h2 id="resultados-title">Tablero de resultados (Promedio aritmético · E3-03)</h2>
        <span class="pill">GET /api/resultados</span>
      </div>

      <div class="filters-bar no-print">
        <input class="search-input" id="res-search" type="search" placeholder="Buscar proyecto por título o ID..." value="${esc(filters.resSearch)}">
        <select class="filter-select" id="res-cat" aria-label="Filtrar por categoría">
          <option value="Todas">Todas las categorías</option>
          ${CATEGORIAS_OFICIALES.map((c) => `<option value="${esc(c)}" ${filters.resCat === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
        </select>
        <select class="filter-select" id="res-estado" aria-label="Filtrar por estado">
          <option value="Todos" ${filters.resEstado === "Todos" ? "selected" : ""}>Todos los estados</option>
          <option value="Evaluados" ${filters.resEstado === "Evaluados" ? "selected" : ""}>Evaluados</option>
          <option value="Sin evaluar" ${filters.resEstado === "Sin evaluar" ? "selected" : ""}>Sin evaluar</option>
        </select>
      </div>

      <div class="table-wrapper" tabindex="0" role="region" aria-labelledby="resultados-caption">
        <table>
          <caption id="resultados-caption">Ranking por categoría y puntaje final (desempate por número de evaluaciones, RN-E5)</caption>
          <thead>
            <tr>
              <th>Pos.</th>
              <th>Proyecto</th>
              <th>Categoría</th>
              <th>Evaluaciones</th>
              <th>Promedio final</th>
              <th class="no-print">Detalle y Constancias</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length ? rows.map((r) => `
              <tr>
                <td data-label="Posición">
                  ${r.posicion !== null
                    ? `<strong>#${r.posicion}</strong>${r.empate_total ? ` <span class="pill pendiente">Empate</span>` : ""}`
                    : `<span class="pill baja">Sin evaluar</span>`}
                </td>
                <th data-label="Proyecto">${esc(r.titulo)} <small style="color:var(--muted); font-weight:400;">(#${r.id_proyecto})</small></th>
                <td data-label="Categoría">${esc(r.categoria)}</td>
                <td data-label="Evaluaciones">${r.num_evaluaciones} juez(es)</td>
                <td data-label="Promedio">
                  ${r.puntaje_final !== null
                    ? `<span class="pill activo">${r.puntaje_final.toFixed(1)} / 100</span>`
                    : `<span style="color:var(--muted);">—</span>`}
                </td>
                <td data-label="Constancias" class="no-print">
                  <button type="button" class="btn sm" data-open-detalle="${r.id_proyecto}">Detalle e integrantes</button>
                </td>
              </tr>
            `).join("") : `<tr><td colspan="6" class="empty-state">No hay proyectos que coincidan con el filtro.</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function bindResultadosEvents(scope) {
  document.getElementById("res-search")?.addEventListener("input", (e) => {
    filters.resSearch = e.target.value;
    renderAll();
    const input = document.getElementById("res-search");
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  });
  document.getElementById("res-cat")?.addEventListener("change", (e) => {
    filters.resCat = e.target.value;
    renderAll();
  });
  document.getElementById("res-estado")?.addEventListener("change", (e) => {
    filters.resEstado = e.target.value;
    renderAll();
  });
  scope.querySelectorAll("[data-open-detalle]").forEach((btn) => {
    btn.addEventListener("click", () => openProyectoDetalle(Number(btn.dataset.openDetalle)));
  });
}

/* ============================================================
   VISTA 1: GENERAL (CAPTURA + ALTA RÁPIDA + TABLERO)
   ============================================================ */
function renderGeneral(container) {
  const recientes = [...state.evaluaciones]
    .sort((a, b) => Number(b.id_evaluacion) - Number(a.id_evaluacion))
    .slice(0, 4);

  container.innerHTML = `
    <div class="grid-2">
      ${buildCapturaCardMarkup()}

      <div style="display: grid; gap: 16px; align-content: start;">
        <section class="card" aria-labelledby="nuevo-eval-title">
          <div class="card-title">
            <h2 id="nuevo-eval-title">Registrar evaluador (E3-01)</h2>
            <span class="pill">POST /api/evaluadores</span>
          </div>

          <form id="form-evaluador-rapido">
            <div class="form-grid">
              <div class="field span-2">
                <label for="nombre_evaluador">Nombre del evaluador *</label>
                <input id="nombre_evaluador" name="nombre_evaluador" type="text" maxlength="120" placeholder="Ej. Dra. Elena Soto" required>
              </div>

              <div class="field span-2">
                <label for="especialidad">Especialidad (Lista cerrada) *</label>
                <select id="especialidad" name="especialidad" required>
                  <option value="">Selecciona especialidad</option>
                  ${CATEGORIAS_OFICIALES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="actions" style="margin-block-start: 16px;">
              <button type="submit" class="btn green">+ Agregar evaluador</button>
              <button type="button" class="btn" id="btn-ver-evaluadores">Administrar (${state.evaluadores.length})</button>
            </div>
          </form>
        </section>

        <section class="card" aria-labelledby="recientes-title">
          <div class="card-title">
            <h2 id="recientes-title">Últimas capturas (Corregir)</h2>
            <span class="pill">${state.evaluaciones.length} total</span>
          </div>
          <div class="list-stack">
            ${recientes.map((ev) => {
              const p = getProyecto(ev.id_proyecto);
              const j = getEvaluador(ev.id_evaluador);
              const canEdit = j && j.estatus === "ACTIVO" && p && (p.estatus || "ACTIVO") === "ACTIVO";
              return `
                <div class="item-row">
                  <div>
                    <strong>${esc(p ? p.titulo : `#${ev.id_proyecto}`)}</strong>
                    <div style="font-size: 12px; color: var(--muted);">
                      ${esc(j ? j.nombre_evaluador : `#${ev.id_evaluador}`)} · ${esc(ev.fecha_actualizacion || ev.fecha_registro)}
                    </div>
                  </div>
                  <div class="actions">
                    <span class="pill activo">${Number(ev.calificacion).toFixed(1)}</span>
                    ${canEdit ? `<button type="button" class="btn sm" data-edit-eval="${ev.id_evaluador}" data-edit-proy="${ev.id_proyecto}">Corregir</button>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </section>
      </div>
    </div>

    ${buildResultadosCardMarkup()}
  `;

  bindCapturaEvents(container);
  bindResultadosEvents(container);

  document.getElementById("btn-ver-evaluadores")?.addEventListener("click", () => setTab("evaluadores"));

  container.querySelectorAll("[data-edit-eval]").forEach((btn) => {
    btn.addEventListener("click", () => {
      captureDraft.id_evaluador = btn.dataset.editEval;
      captureDraft.id_proyecto = btn.dataset.editProy;
      renderAll();
    });
  });

  document.getElementById("form-evaluador-rapido")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nombre = document.getElementById("nombre_evaluador").value.trim();
    const especialidad = document.getElementById("especialidad").value;
    if (!nombre || !especialidad) return;

    await saveEvaluador(null, nombre, especialidad);
    renderAll();
  });
}

/* ============================================================
   VISTA 2: DIRECTORIO DE EVALUADORES (E3-01)
   ============================================================ */
function renderEvaluadoresPage(container) {
  const q = filters.evalSearch.trim().toLowerCase();
  const rows = state.evaluadores.filter((ev) => {
    const matchText = !q || `${ev.nombre_evaluador} ${ev.especialidad} ${ev.id_evaluador}`.toLowerCase().includes(q);
    const matchEsp = filters.evalEsp === "Todas" || ev.especialidad === filters.evalEsp;
    const matchStatus = filters.evalStatus === "Todos" || ev.estatus === filters.evalStatus;
    return matchText && matchEsp && matchStatus;
  });

  container.innerHTML = `
    <section class="card" aria-labelledby="dir-eval-title">
      <div class="card-title">
        <h2 id="dir-eval-title">Directorio y gestión de evaluadores (E3-01)</h2>
        <button type="button" class="btn sm primary" id="btn-new-evaluador">+ Nuevo evaluador</button>
      </div>

      <div class="filters-bar">
        <input class="search-input" id="eval-search" type="search" placeholder="Buscar por nombre, ID o especialidad..." value="${esc(filters.evalSearch)}">
        <select class="filter-select" id="eval-filter-esp" aria-label="Filtrar por especialidad">
          <option value="Todas">Todas las especialidades</option>
          ${CATEGORIAS_OFICIALES.map((c) => `<option value="${esc(c)}" ${filters.evalEsp === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
        </select>
        <select class="filter-select" id="eval-filter-status" aria-label="Filtrar por estatus">
          <option value="Todos" ${filters.evalStatus === "Todos" ? "selected" : ""}>Todos los estatus</option>
          <option value="ACTIVO" ${filters.evalStatus === "ACTIVO" ? "selected" : ""}>ACTIVO</option>
          <option value="INACTIVO" ${filters.evalStatus === "INACTIVO" ? "selected" : ""}>INACTIVO</option>
        </select>
      </div>

      <div class="table-wrapper" tabindex="0" role="region" aria-label="Tabla de evaluadores">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre del evaluador</th>
              <th>Especialidad</th>
              <th>Evaluaciones</th>
              <th>Estatus</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length ? rows.map((ev) => {
              const count = state.evaluaciones.filter((x) => Number(x.id_evaluador) === Number(ev.id_evaluador)).length;
              const isActive = ev.estatus === "ACTIVO";
              return `
                <tr>
                  <td><b>#${ev.id_evaluador}</b></td>
                  <th data-label="Nombre">${esc(ev.nombre_evaluador)}</th>
                  <td data-label="Especialidad">${esc(ev.especialidad)}</td>
                  <td data-label="Evaluaciones">${count} registro(s)</td>
                  <td data-label="Estatus"><span class="pill ${isActive ? "activo" : "baja"}">${esc(ev.estatus)}</span></td>
                  <td data-label="Acciones">
                    <div class="actions">
                      <button type="button" class="btn sm" data-edit-juez="${ev.id_evaluador}">Editar</button>
                      <button type="button" class="btn sm ${isActive ? "danger" : "green"}" data-toggle-juez="${ev.id_evaluador}">
                        ${isActive ? "Dar de baja" : "Reactivar"}
                      </button>
                    </div>
                  </td>
                </tr>
              `;
            }).join("") : `<tr><td colspan="6" class="empty-state">No hay evaluadores que coincidan.</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>
  `;

  document.getElementById("btn-new-evaluador").addEventListener("click", () => openEvaluadorModal());
  document.getElementById("eval-search").addEventListener("input", (e) => {
    filters.evalSearch = e.target.value;
    renderAll();
    const input = document.getElementById("eval-search");
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  });
  document.getElementById("eval-filter-esp").addEventListener("change", (e) => {
    filters.evalEsp = e.target.value;
    renderAll();
  });
  document.getElementById("eval-filter-status").addEventListener("change", (e) => {
    filters.evalStatus = e.target.value;
    renderAll();
  });
  container.querySelectorAll("[data-edit-juez]").forEach((btn) => {
    btn.addEventListener("click", () => openEvaluadorModal(Number(btn.dataset.editJuez)));
  });
  container.querySelectorAll("[data-toggle-juez]").forEach((btn) => {
    btn.addEventListener("click", () => promptToggleEvaluador(Number(btn.dataset.toggleJuez)));
  });
}

/* ============================================================
   VISTA 3: RANKING Y ESTADÍSTICAS POR CATEGORÍA (E3-03)
   ============================================================ */
function renderResultadosPage(container) {
  const all = computeResultados(false);
  const evaluados = all.filter((r) => r.num_evaluaciones > 0);
  const empates = evaluados.filter((r) => r.empate_total).length;

  container.innerHTML = `
    ${buildResultadosCardMarkup()}

    <div class="grid-2">
      <section class="card" aria-labelledby="stats-cat-title">
        <div class="card-title">
          <h2 id="stats-cat-title">Promedio por categoría oficial</h2>
          <span class="pill">Lista cerrada</span>
        </div>
        <div class="list-stack">
          ${CATEGORIAS_OFICIALES.map((cat) => {
            const deCat = evaluados.filter((r) => r.categoria === cat);
            const avgCat = deCat.length
              ? (deCat.reduce((a, b) => a + b.puntaje_final, 0) / deCat.length).toFixed(1)
              : "0.0";
            return `
              <div class="progress-item">
                <div class="progress-head">
                  <strong>${esc(cat)}</strong>
                  <span><b>${avgCat}</b> pts · ${deCat.length} proyecto(s)</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${Math.min(100, Number(avgCat))}%"></div></div>
              </div>
            `;
          }).join("")}
        </div>
      </section>

      <section class="card" aria-labelledby="stats-resumen-title">
        <div class="card-title">
          <h2 id="stats-resumen-title">Resumen para premiación</h2>
          <span class="pill">RN-E3 / RN-E5</span>
        </div>
        <div class="kv-grid">
          <div class="kv-item"><small>Proyectos activos</small><strong>${all.length}</strong></div>
          <div class="kv-item"><small>Evaluaciones registradas</small><strong>${state.evaluaciones.length}</strong></div>
          <div class="kv-item"><small>Empates persistentes</small><strong>${empates}</strong></div>
          <div class="kv-item"><small>Mayor puntaje</small><strong>${evaluados[0] ? `${evaluados[0].puntaje_final.toFixed(1)} pts` : "—"}</strong></div>
        </div>
        <p style="margin: 14px 0 0; color: var(--muted); font-size: 12px;">
          Los proyectos inactivos/baja no se listan en este ranking, aunque sus calificaciones previas permanecen en el historial (RN-E4).
        </p>
      </section>
    </div>
  `;

  bindResultadosEvents(container);
}

/* ============================================================
   VISTA 4: AVANCE DE EVALUACIÓN (E3-05 · RF-11)
   ============================================================ */
function renderAvancePage(container) {
  const resultados = computeResultados(false);
  const sinEvaluar = resultados.filter((r) => r.num_evaluaciones === 0);
  const proyectosActivos = state.proyectos.filter((p) => (p.estatus || "ACTIVO") === "ACTIVO");
  const juecesActivos = state.evaluadores.filter((e) => e.estatus === "ACTIVO");

  container.innerHTML = `
    <div class="grid-2">
      <section class="card" aria-labelledby="sin-eval-title">
        <div class="card-title">
          <h2 id="sin-eval-title">Proyectos sin evaluar (E3-05 · RN-E3)</h2>
          <span class="pill ${sinEvaluar.length ? "pendiente" : "activo"}">${sinEvaluar.length} pendiente(s)</span>
        </div>
        ${sinEvaluar.length ? `
          <div class="list-stack">
            ${sinEvaluar.map((p) => `
              <div class="item-row">
                <div>
                  <strong>#${p.id_proyecto} · ${esc(p.titulo)}</strong>
                  <div style="font-size: 12px; color: var(--muted);">Categoría: ${esc(p.categoria)}</div>
                </div>
                <button type="button" class="btn sm primary" data-calificar-proy="${p.id_proyecto}">Calificar →</button>
              </div>
            `).join("")}
          </div>
        ` : `<div class="success-box">Todos los proyectos activos cuentan con al menos una evaluación.</div>`}
      </section>

      <section class="card" aria-labelledby="jueces-avance-title">
        <div class="card-title">
          <h2 id="jueces-avance-title">Evaluaciones pendientes por juez activo</h2>
          <span class="pill">${juecesActivos.length} jueces activos</span>
        </div>
        <div class="list-stack">
          ${juecesActivos.map((j) => {
            const hechas = state.evaluaciones.filter(
              (ev) => Number(ev.id_evaluador) === Number(j.id_evaluador)
                && proyectosActivos.some((p) => Number(p.id_proyecto) === Number(ev.id_proyecto))
            ).length;
            const total = proyectosActivos.length || 1;
            const pct = Math.round((hechas / total) * 100);
            const pendientes = Math.max(0, proyectosActivos.length - hechas);
            return `
              <div class="progress-item">
                <div class="progress-head">
                  <span><strong>${esc(j.nombre_evaluador)}</strong> <small style="color:var(--muted);">(${esc(j.especialidad)})</small></span>
                  <span class="pill">${hechas}/${proyectosActivos.length} · ${pendientes} pendiente(s)</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              </div>
            `;
          }).join("")}
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll("[data-calificar-proy]").forEach((btn) => {
    btn.addEventListener("click", () => setTab("general", { id_proyecto: btn.dataset.calificarProy }));
  });
}

/* ============================================================
   MODALES: EVALUADOR, BAJA LÓGICA, DETALLE Y CONSTANCIAS (E3-04)
   ============================================================ */
async function saveEvaluador(id, nombre, especialidad) {
  if (id) {
    if (apiOnline) {
      const resp = await apiRequest(`/evaluadores/${id}`, {
        method: "PUT",
        body: JSON.stringify({ nombre_evaluador: nombre, especialidad })
      });
      if (!resp.ok && resp.status !== 0) {
        showToast(resp.data?.error || "No se pudo actualizar el evaluador.", "error");
        return;
      }
    }
    const ev = getEvaluador(id);
    if (ev) {
      ev.nombre_evaluador = nombre;
      ev.especialidad = especialidad;
    }
    showToast("Evaluador actualizado.", "success");
  } else {
    let created = null;
    if (apiOnline) {
      const resp = await apiRequest("/evaluadores", {
        method: "POST",
        body: JSON.stringify({ nombre_evaluador: nombre, especialidad })
      });
      if (!resp.ok && resp.status !== 0) {
        showToast(resp.data?.error || "No se pudo registrar el evaluador.", "error");
        return;
      }
      created = resp.data?.dato || null;
    }
    const nextId = Math.max(0, ...state.evaluadores.map((x) => Number(x.id_evaluador) || 0)) + 1;
    state.evaluadores.push(created || {
      id_evaluador: nextId,
      nombre_evaluador: nombre,
      especialidad,
      estatus: "ACTIVO"
    });
    showToast(`Evaluador ${nombre} registrado como ACTIVO (CP-01).`, "success");
  }
  saveLocalState();
}

function openEvaluadorModal(id = null) {
  const dlg = document.getElementById("dialog-evaluador");
  const selectEsp = document.getElementById("eval-modal-especialidad");
  selectEsp.innerHTML = CATEGORIAS_OFICIALES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");

  const ev = id ? getEvaluador(id) : null;
  document.getElementById("eval-modal-id").value = ev ? ev.id_evaluador : "";
  document.getElementById("eval-modal-nombre").value = ev ? ev.nombre_evaluador : "";
  selectEsp.value = ev ? ev.especialidad : CATEGORIAS_OFICIALES[0];
  document.getElementById("dialog-eval-title").textContent = ev ? "Editar evaluador" : "Nuevo evaluador";
  document.getElementById("dialog-eval-sub").textContent = ev
    ? `Actualiza los datos del evaluador #${ev.id_evaluador}.`
    : "Registra un juez con su especialidad del catálogo cerrado.";

  dlg.showModal();
}

function promptToggleEvaluador(id) {
  const ev = getEvaluador(id);
  if (!ev) return;

  const isGivingBaja = ev.estatus === "ACTIVO";
  const count = state.evaluaciones.filter((e) => Number(e.id_evaluador) === Number(id)).length;
  const dlg = document.getElementById("dialog-confirm-baja");
  const title = document.getElementById("confirm-title");
  const msg = document.getElementById("confirm-message");
  const acceptBtn = document.getElementById("btn-accept-confirm");

  if (isGivingBaja) {
    title.textContent = `¿Dar de baja a ${ev.nombre_evaluador}?`;
    msg.innerHTML = `Pasará a estatus <b>INACTIVO</b> y no podrá capturar nuevas calificaciones (RN-E1). Sus <b>${count}</b> evaluaciones previas se conservarán en el promedio.`;
    acceptBtn.textContent = "Confirmar baja lógica";
    acceptBtn.className = "btn danger-solid";
  } else {
    title.textContent = `¿Reactivar a ${ev.nombre_evaluador}?`;
    msg.innerHTML = "El evaluador volverá a estatus <b>ACTIVO</b> para capturar calificaciones.";
    acceptBtn.textContent = "Reactivar";
    acceptBtn.className = "btn green";
  }

  pendingConfirmAction = async () => {
    const newStatus = isGivingBaja ? "INACTIVO" : "ACTIVO";
    if (apiOnline) {
      await apiRequest(`/evaluadores/${id}/estatus`, {
        method: "PATCH",
        body: JSON.stringify({ estatus: newStatus })
      });
    }
    ev.estatus = newStatus;
    saveLocalState();
    dlg.close();
    showToast(
      isGivingBaja
        ? `${ev.nombre_evaluador} pasó a INACTIVO; sus calificaciones se conservan (CP-09).`
        : `${ev.nombre_evaluador} reactivado como ACTIVO.`,
      "success"
    );
    renderAll();
  };

  dlg.showModal();
}

function openProyectoDetalle(idProyecto) {
  const row = computeResultados(true).find((r) => Number(r.id_proyecto) === Number(idProyecto));
  if (!row) return;

  const dlg = document.getElementById("dialog-detalle");
  document.getElementById("detalle-title").textContent = `${row.titulo} (#${row.id_proyecto})`;
  document.getElementById("detalle-sub").textContent = `Categoría: ${row.categoria} · ${row.estado_evaluacion}`;

  const integrantes = (row.integrantes || []).map((mat) => {
    const p = state.participantes.find((x) => x.matricula === mat);
    return p || { matricula: mat, nombre_completo: "Participante no encontrado", semestre: "-", grupo: "-", estatus: "NO REGISTRADO" };
  });

  document.getElementById("detalle-body").innerHTML = `
    <div class="kv-grid">
      <div class="kv-item"><small>Promedio final</small><strong>${row.puntaje_final !== null ? `${row.puntaje_final.toFixed(1)} / 100.0` : "Sin evaluar"}</strong></div>
      <div class="kv-item"><small>Evaluaciones registradas</small><strong>${row.num_evaluaciones} juez(es)</strong></div>
    </div>

    <div>
      <h2 style="font-size: 15px; margin: 0 0 10px;">Evaluaciones por juez (E3-04 · RF-09)</h2>
      ${row.evals.length ? `
        <div class="list-stack">
          ${row.evals.map((ev) => {
            const j = getEvaluador(ev.id_evaluador);
            return `
              <div class="kv-item" style="background: var(--white);">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                  <strong>${esc(j ? j.nombre_evaluador : `Juez #${ev.id_evaluador}`)} ${j && j.estatus === "INACTIVO" ? '<span class="pill baja">INACTIVO (RN-E1)</span>' : ""}</strong>
                  <span class="pill activo">${Number(ev.calificacion).toFixed(1)} pts</span>
                </div>
                <p style="margin: 6px 0 4px; color: var(--ink); font-size: 13px;">${esc(ev.observaciones || "Sin observaciones.")}</p>
                <small>Registro: ${esc(ev.fecha_registro)}${ev.fecha_actualizacion ? ` · Modificación: ${esc(ev.fecha_actualizacion)}` : ""}</small>
              </div>
            `;
          }).join("")}
        </div>
      ` : `<div class="warn-box">Este proyecto aún no tiene evaluaciones registradas (RN-E3).</div>`}
    </div>

    <div>
      <h2 style="font-size: 15px; margin: 0 0 10px;">Integrantes y constancias (RF-12)</h2>
      <div class="list-stack">
        ${integrantes.map((part) => {
          const isActivo = part.estatus === "ACTIVO";
          return `
            <div class="item-row">
              <div class="item-meta">
                <div class="avatar">${initials(part.nombre_completo)}</div>
                <div>
                  <strong>${esc(part.nombre_completo)}</strong>
                  <div style="font-size: 12px; color: var(--muted);">
                    Matrícula: <code>${esc(part.matricula)}</code> · ${esc(part.semestre)}° / Grupo ${esc(part.grupo)}
                  </div>
                </div>
              </div>
              <div class="actions">
                <span class="pill ${isActivo ? "activo" : "baja"}">${esc(part.estatus)}</span>
                <button type="button" class="btn sm ${isActivo ? "primary" : "danger"}" data-constancia="${esc(part.matricula)}" data-proy="${row.id_proyecto}">
                  Constancia
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
      <div id="constancia-alert" style="margin-block-start: 10px;" hidden></div>
    </div>
  `;

  document.getElementById("detalle-body").querySelectorAll("[data-constancia]").forEach((btn) => {
    btn.addEventListener("click", () => consultarConstancia(btn.dataset.constancia, Number(btn.dataset.proy)));
  });

  dlg.showModal();
}

async function consultarConstancia(matricula, idProyecto) {
  const alertEl = document.getElementById("constancia-alert");
  alertEl.hidden = true;

  let participant = state.participantes.find((p) => p.matricula === matricula);
  if (apiOnline) {
    const resp = await apiRequest(`/participantes/${encodeURIComponent(matricula)}`);
    if (resp.status === 409) {
      alertEl.className = "alert-box";
      alertEl.textContent = `HTTP 409 — Constancia bloqueada: la matrícula ${matricula} tiene BAJA DEFINITIVA (CP-14).`;
      alertEl.hidden = false;
      return;
    }
    if (resp.ok && resp.data?.matricula) {
      participant = resp.data;
    }
  }

  if (!participant) {
    alertEl.className = "alert-box";
    alertEl.textContent = `HTTP 404 — No existe la matrícula ${matricula}.`;
    alertEl.hidden = false;
    return;
  }

  if (participant.estatus !== "ACTIVO") {
    alertEl.className = "alert-box";
    alertEl.textContent = `HTTP 409 — Constancia bloqueada: ${participant.nombre_completo} (${participant.matricula}) tiene estatus ${participant.estatus} (CP-14).`;
    alertEl.hidden = false;
    showToast("Constancia bloqueada por baja definitiva (409).", "error");
    return;
  }

  const proy = computeResultados(true).find((r) => Number(r.id_proyecto) === Number(idProyecto));
  document.getElementById("constancia-body").innerHTML = `
    <div class="certificate-box">
      <span class="pill" style="margin: auto;">Feria Tecnológica Universitaria · HTTP 200 ACTIVO</span>
      <h2 id="constancia-title">Constancia de Participación</h2>
      <p style="margin: 0; color: var(--muted);">Se otorga el presente reconocimiento a:</p>
      <div class="certificate-name">${esc(participant.nombre_completo)}</div>
      <p style="margin: 4px 0 0; font-size: 13px;">
        Matrícula <b>${esc(participant.matricula)}</b> · ${esc(participant.semestre)}° Semestre · Grupo <b>${esc(participant.grupo)}</b>
      </p>
      <p style="margin: 6px 0 0; font-size: 13px;">
        Por su participación con el proyecto <b>«${esc(proy ? proy.titulo : "")}»</b>
        en la categoría <b>${esc(proy ? proy.categoria : "")}</b>
        ${proy && proy.puntaje_final !== null ? `con un puntaje final de <b>${proy.puntaje_final.toFixed(1)} / 100.0</b>.` : "."}
      </p>
      <small style="color: var(--muted); margin-block-start: 6px;">Módulo de Evaluaciones y Resultados</small>
    </div>
  `;
  document.getElementById("dialog-constancia").showModal();
}

function exportResultadosCSV() {
  const rows = getFilteredResultados();
  const header = ["Posicion", "ID Proyecto", "Titulo", "Categoria", "Evaluaciones", "Promedio Final", "Estado"];
  const lines = rows.map((r) => [
    r.posicion ?? "-",
    r.id_proyecto,
    `"${String(r.titulo).replace(/"/g, '""')}"`,
    `"${String(r.categoria).replace(/"/g, '""')}"`,
    r.num_evaluaciones,
    r.puntaje_final !== null ? r.puntaje_final.toFixed(1) : "Sin evaluar",
    r.estado_evaluacion
  ].join(","));

  const csv = "\uFEFF" + [header.join(","), ...lines].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `resultados_feria_tecnologica_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Resultados exportados a CSV.", "success");
}

function initEvents() {
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menu-toggle");
  const backdrop = document.getElementById("drawer-backdrop");

  const setDrawer = (open) => {
    sidebar.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
  };

  menuToggle.addEventListener("click", () => setDrawer(!sidebar.classList.contains("open")));
  backdrop.addEventListener("click", () => setDrawer(false));

  document.querySelectorAll("#module-tabs [data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => setTab(btn.dataset.tab));
  });

  document.getElementById("btn-export-csv").addEventListener("click", exportResultadosCSV);
  document.getElementById("btn-export-pdf").addEventListener("click", () => window.print());
  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    state = createSeedState();
    saveLocalState();
    captureDraft = { id_evaluador: "", id_proyecto: "" };
    showToast("Datos de prueba restaurados.", "success");
    renderAll();
  });

  // Modal Evaluador
  document.getElementById("btn-cancel-eval").addEventListener("click", () => document.getElementById("dialog-evaluador").close());
  document.getElementById("form-evaluador-modal").addEventListener("submit", async (e) => {
    e.preventDefault();
    const idRaw = document.getElementById("eval-modal-id").value;
    const nombre = document.getElementById("eval-modal-nombre").value.trim();
    const especialidad = document.getElementById("eval-modal-especialidad").value;
    if (!nombre || !especialidad) return;

    await saveEvaluador(idRaw ? Number(idRaw) : null, nombre, especialidad);
    document.getElementById("dialog-evaluador").close();
    renderAll();
  });

  // Modal Baja Lógica
  document.getElementById("btn-cancel-confirm").addEventListener("click", () => {
    pendingConfirmAction = null;
    document.getElementById("dialog-confirm-baja").close();
  });
  document.getElementById("btn-accept-confirm").addEventListener("click", () => {
    if (typeof pendingConfirmAction === "function") pendingConfirmAction();
  });

  // Modal Detalle y Constancia
  document.getElementById("btn-close-detalle").addEventListener("click", () => document.getElementById("dialog-detalle").close());
  document.getElementById("btn-close-constancia").addEventListener("click", () => document.getElementById("dialog-constancia").close());
  document.getElementById("btn-print-constancia").addEventListener("click", () => window.print());
}

initEvents();
setTab("general");
syncWithBackend();
