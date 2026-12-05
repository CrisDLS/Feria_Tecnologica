/*
  modulos/equipo-1-participantes/app.js
  Lógica del Módulo 1: Participantes (Equipo 1).
  Conecta con /api/participantes y aplica validaciones en vivo, edición, bajas definitivas y accesibilidad.
*/

const API_BASE = "http://127.0.0.1:5000/api/participantes";
const HEALTH_URL = "http://127.0.0.1:5000/api/health";
const WRITE_HEADERS = {
  "Content-Type": "application/json",
  "X-Rol": "ORGANIZADOR",
  "X-Actor": "Organizador Equipo 1"
};

const ESTATUS_ACTIVO = "ACTIVO";
const ESTATUS_BAJA = "BAJA DEFINITIVA";
const MATRICULA_REGEX = /^\d{8}$/;

let participantes = [];
let filtroEstatus = "TODOS";
let filtroTexto = "";
let matriculaEnEdicion = null;
let matriculaEnBaja = null;
let apiDisponible = false;
let ultimoFocoAntesToast = null;

// Elementos de navegación móvil y estado de API
const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menu-toggle");
const backdrop = document.getElementById("drawer-backdrop");
const apiDot = document.getElementById("api-dot");
const apiLabel = document.getElementById("api-label");
const apiDetail = document.getElementById("api-detail");
const apiOfflineBanner = document.getElementById("api-offline-banner");
const btnReintentarApi = document.getElementById("btn-reintentar-api");

// Elementos de Pantalla 1 (Alta)
const formRegistro = document.getElementById("form-registro");
const inputMatricula = document.getElementById("matricula");
const inputNombre = document.getElementById("nombre_completo");
const selectSemestre = document.getElementById("semestre");
const inputGrupo = document.getElementById("grupo");
const alertaMatricula = document.getElementById("alerta-matricula");
const btnConfirmar = document.getElementById("btn-confirmar");

// Elementos de Pantalla 2 (Directorio)
const countTotal = document.getElementById("count-total");
const countActivos = document.getElementById("count-activos");
const countBajas = document.getElementById("count-bajas");
const directorioCount = document.getElementById("directorio-count");
const inputBuscar = document.getElementById("buscar-participante");
const tbodyDirectorio = document.getElementById("directorio-tbody");
const filterPills = document.querySelectorAll(".filter-pill");

// Modal de edición
const modalEditar = document.getElementById("modal-editar");
const formEditar = document.getElementById("form-editar");
const editMatricula = document.getElementById("edit-matricula");
const editNombre = document.getElementById("edit-nombre");
const editSemestre = document.getElementById("edit-semestre");
const editGrupo = document.getElementById("edit-grupo");
const alertaEditar = document.getElementById("alerta-editar");
const btnCancelarEditar = document.getElementById("btn-cancelar-editar");
const btnGuardarEditar = document.getElementById("btn-guardar-editar");

// Modal de baja
const modalBaja = document.getElementById("modal-baja");
const formBaja = document.getElementById("form-baja");
const modalBajaNombre = document.getElementById("modal-baja-nombre");
const modalBajaDetalle = document.getElementById("modal-baja-detalle");
const inputMotivoBaja = document.getElementById("motivo-baja");
const alertaBaja = document.getElementById("alerta-baja");
const btnCancelarBaja = document.getElementById("btn-cancelar-baja");
const btnConfirmarBaja = document.getElementById("btn-confirmar-baja");

// Notificaciones accesibles
const toastRegion = document.getElementById("toast-region");
const srAnnouncer = document.getElementById("sr-announcer");

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizarMatricula(raw) {
  return String(raw ?? "").replace(/\s+/g, "").toUpperCase();
}

function normalizarGrupo(raw) {
  return String(raw ?? "").replace(/\s+/g, "").toUpperCase();
}

function formatearFecha(iso) {
  if (!iso) return "";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  return fecha.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "short",
    day: "2-digit"
  });
}

// =========================================================================
// Menú móvil
// =========================================================================
function setDrawer(open) {
  sidebar.classList.toggle("open", open);
  backdrop.classList.toggle("open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
}

menuToggle.addEventListener("click", () => setDrawer(!sidebar.classList.contains("open")));
backdrop.addEventListener("click", () => setDrawer(false));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && sidebar.classList.contains("open")) {
    setDrawer(false);
    menuToggle.focus();
  }
});

// =========================================================================
// Sincronización de errores accesibles (:user-invalid / aria-invalid)
// =========================================================================
function setFieldError(el, isInvalid) {
  if (!el) return;
  const errorId = el.dataset.error;
  el.setAttribute("aria-invalid", isInvalid ? "true" : "false");
  el.classList.toggle("user-invalid-fallback", isInvalid);

  if (errorId) {
    const ids = (el.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (isInvalid) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  }
}

function wireAccessibleValidation(container) {
  const interacted = new WeakSet();

  const validateControl = (el, announce = false) => {
    if (!el?.matches?.("input, select, textarea")) return;
    if (el.disabled || el.readOnly) return;

    let invalid = !el.checkValidity();
    if (el === inputMatricula && el.value.trim() !== "") {
      invalid = !MATRICULA_REGEX.test(normalizarMatricula(el.value));
    }
    if (el === inputNombre || el === editNombre) {
      const len = el.value.trim().length;
      invalid = len < 3 || len > 100;
    }
    if (el === inputGrupo || el === editGrupo) {
      const len = normalizarGrupo(el.value).length;
      invalid = len < 1 || len > 5;
    }
    if (el === inputMotivoBaja) {
      invalid = el.value.trim().length === 0;
    }

    setFieldError(el, invalid);

    if (announce && invalid && el.dataset.error) {
      const errNode = document.getElementById(el.dataset.error);
      if (errNode) {
        srAnnouncer.textContent = errNode.textContent;
      }
    }
  };

  container.addEventListener(
    "blur",
    (e) => {
      interacted.add(e.target);
      validateControl(e.target, true);
    },
    true
  );

  container.addEventListener("input", (e) => {
    if (interacted.has(e.target) || e.target.getAttribute("aria-invalid") === "true") {
      validateControl(e.target, false);
    }
  });

  container.addEventListener(
    "change",
    (e) => {
      interacted.add(e.target);
      validateControl(e.target, true);
    },
    true
  );
}

wireAccessibleValidation(formRegistro);
wireAccessibleValidation(formEditar);
wireAccessibleValidation(formBaja);

// =========================================================================
// Notificaciones Toast (popover="manual" + fallback)
// =========================================================================
function announceMessage(message) {
  if (typeof document.ariaNotify === "function") {
    document.ariaNotify(message);
  } else {
    srAnnouncer.textContent = "";
    setTimeout(() => {
      srAnnouncer.textContent = message;
    }, 50);
  }
}

function showToast(message, type = "info") {
  // Evitar mostrar toasts mientras haya un modal abierto
  if (modalEditar.open || modalBaja.open) return;

  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.setAttribute("popover", "manual");

  const textSpan = document.createElement("span");
  textSpan.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "toast-close";
  closeBtn.setAttribute("aria-label", "Cerrar notificación");
  closeBtn.textContent = "×";

  toast.append(textSpan, closeBtn);
  toastRegion.appendChild(toast);

  const supportsPopover = typeof toast.showPopover === "function";
  if (supportsPopover) {
    try {
      toast.showPopover();
    } catch {
      toast.classList.add(":popover-open");
    }
  } else {
    toast.classList.add(":popover-open");
  }

  announceMessage(message);

  let dismissTimer = null;

  const removeToast = () => {
    clearTimeout(dismissTimer);
    if (supportsPopover) {
      try {
        if (toast.matches(":popover-open")) toast.hidePopover();
      } catch {
        // Ignorar si ya estaba oculto
      }
    }
    toast.remove();
  };

  const scheduleDismiss = () => {
    clearTimeout(dismissTimer);
    dismissTimer = setTimeout(() => {
      if (toast.contains(document.activeElement)) return;
      removeToast();
    }, 4200);
  };

  closeBtn.addEventListener("click", () => {
    const nextToast = toast.nextElementSibling || toast.previousElementSibling;
    const focusTarget = nextToast?.querySelector(".toast-close") || ultimoFocoAntesToast;
    removeToast();
    if (focusTarget && document.contains(focusTarget)) {
      focusTarget.focus();
    }
  });

  toast.addEventListener("focusin", () => {
    ultimoFocoAntesToast = ultimoFocoAntesToast || document.activeElement;
    clearTimeout(dismissTimer);
  });

  toast.addEventListener("focusout", () => {
    setTimeout(() => {
      if (!toast.contains(document.activeElement) && document.contains(toast)) {
        scheduleDismiss();
      }
    }, 50);
  });

  scheduleDismiss();
}

// =========================================================================
// Estado de conexión y carga de datos desde Flask
// =========================================================================
function setApiStatus(online, detailText) {
  apiDisponible = online;
  apiDot.classList.toggle("online", online);
  apiDot.classList.toggle("offline", !online);
  apiLabel.textContent = online ? "API conectada" : "API sin conexión";
  apiDetail.textContent = detailText;
  apiOfflineBanner.hidden = online;
  actualizarEstadoBotonRegistro();
}

async function cargarParticipantes() {
  try {
    const [healthRes, listRes] = await Promise.all([
      fetch(HEALTH_URL),
      fetch(API_BASE)
    ]);

    if (!healthRes.ok || !listRes.ok) {
      throw new Error("Respuesta no válida del servidor");
    }

    const data = await listRes.json();
    participantes = Array.isArray(data) ? data : [];
    setApiStatus(true, "Flask activo en :5000");
    actualizarContadores();
    renderDirectorio();
    evaluarMatriculaEnVivo();
  } catch {
    setApiStatus(false, "Inicia backend/app.py");
    tbodyDirectorio.innerHTML =
      '<tr><td colspan="5" class="empty-cell">No se pudo conectar con el servidor Flask en http://127.0.0.1:5000.</td></tr>';
  }
}

btnReintentarApi.addEventListener("click", cargarParticipantes);

// =========================================================================
// Pantalla 1: Validación en vivo y registro rápido
// =========================================================================
function mostrarAlertaMatricula(tipo, mensaje) {
  alertaMatricula.className = `alert-box span-2 alert-box--${tipo}`;
  alertaMatricula.textContent = mensaje;
  alertaMatricula.hidden = false;
}

function ocultarAlertaMatricula() {
  alertaMatricula.hidden = true;
  alertaMatricula.textContent = "";
}

function evaluarMatriculaEnVivo() {
  const mat = normalizarMatricula(inputMatricula.value);
  if (inputMatricula.value !== mat) {
    inputMatricula.value = mat;
  }

  if (!mat) {
    ocultarAlertaMatricula();
    actualizarEstadoBotonRegistro();
    return { valida: false, disponible: false };
  }

  if (!MATRICULA_REGEX.test(mat)) {
    mostrarAlertaMatricula(
      "danger",
      "Formato inválido: la matrícula debe contener exactamente 8 dígitos numéricos."
    );
    setFieldError(inputMatricula, true);
    actualizarEstadoBotonRegistro();
    return { valida: false, disponible: false };
  }

  const existente = participantes.find((p) => p.matricula === mat);
  if (existente) {
    if (existente.estatus === ESTATUS_BAJA) {
      // Privacidad: no mostrar el nombre completo en bajas definitivas
      mostrarAlertaMatricula(
        "danger",
        `Reingreso bloqueado: la matrícula ${mat} pertenece a un alumno con BAJA DEFINITIVA y no puede volver a inscribirse en esta edición.`
      );
    } else {
      mostrarAlertaMatricula("warning", "Esta matrícula ya está registrada como ACTIVA.");
    }
    setFieldError(inputMatricula, false);
    actualizarEstadoBotonRegistro();
    return { valida: true, disponible: false };
  }

  mostrarAlertaMatricula("success", `Matrícula ${mat} disponible para inscripción.`);
  setFieldError(inputMatricula, false);
  actualizarEstadoBotonRegistro();
  return { valida: true, disponible: true };
}

function formularioRegistroCompletoYValido() {
  const mat = normalizarMatricula(inputMatricula.value);
  const nombre = inputNombre.value.trim();
  const semestre = Number(selectSemestre.value);
  const grupo = normalizarGrupo(inputGrupo.value);

  if (!MATRICULA_REGEX.test(mat)) return false;
  if (participantes.some((p) => p.matricula === mat)) return false;
  if (nombre.length < 3 || nombre.length > 100) return false;
  if (!Number.isInteger(semestre) || semestre < 1 || semestre > 9) return false;
  if (grupo.length < 1 || grupo.length > 5) return false;
  return true;
}

function actualizarEstadoBotonRegistro() {
  btnConfirmar.disabled = !apiDisponible || !formularioRegistroCompletoYValido();
}

inputMatricula.addEventListener("input", evaluarMatriculaEnVivo);
inputNombre.addEventListener("input", actualizarEstadoBotonRegistro);
selectSemestre.addEventListener("change", actualizarEstadoBotonRegistro);
inputGrupo.addEventListener("input", () => {
  const norm = normalizarGrupo(inputGrupo.value);
  if (inputGrupo.value !== norm) {
    inputGrupo.value = norm;
  }
  actualizarEstadoBotonRegistro();
});

formRegistro.addEventListener("reset", () => {
  setTimeout(() => {
    ocultarAlertaMatricula();
    [inputMatricula, inputNombre, selectSemestre, inputGrupo].forEach((el) =>
      setFieldError(el, false)
    );
    actualizarEstadoBotonRegistro();
  }, 0);
});

formRegistro.addEventListener("submit", async (e) => {
  e.preventDefault();

  const matricula = normalizarMatricula(inputMatricula.value);
  const nombre_completo = inputNombre.value.trim();
  const semestre = Number(selectSemestre.value);
  const grupo = normalizarGrupo(inputGrupo.value);

  if (!formularioRegistroCompletoYValido()) {
    const firstInvalid = [inputMatricula, inputNombre, selectSemestre, inputGrupo].find(
      (el) => !el.checkValidity() || (el === inputMatricula && !MATRICULA_REGEX.test(matricula))
    );
    if (firstInvalid) {
      setFieldError(firstInvalid, true);
      firstInvalid.focus();
    }
    actualizarEstadoBotonRegistro();
    return;
  }

  btnConfirmar.disabled = true;
  try {
    const response = await fetch(API_BASE, {
      method: "POST",
      headers: WRITE_HEADERS,
      body: JSON.stringify({ matricula, nombre_completo, semestre, grupo })
    });
    const payload = await response.json();

    if (!response.ok) {
      mostrarAlertaMatricula("danger", payload.error || "No se pudo registrar al participante.");
      showToast(payload.error || "Error al registrar participante.", "danger");
      await cargarParticipantes();
      return;
    }

    formRegistro.reset();
    await cargarParticipantes();
    showToast(`Participante ${payload.nombre_completo} inscrito correctamente.`, "success");
  } catch {
    setApiStatus(false, "Inicia backend/app.py");
    showToast("Error de conexión con la API al registrar participante.", "danger");
  } finally {
    actualizarEstadoBotonRegistro();
  }
});

// =========================================================================
// Pantalla 2: Contadores, búsqueda en tiempo real y directorio
// =========================================================================
function actualizarContadores() {
  const total = participantes.length;
  const activos = participantes.filter((p) => p.estatus === ESTATUS_ACTIVO).length;
  const bajas = participantes.filter((p) => p.estatus === ESTATUS_BAJA).length;

  countTotal.textContent = String(total);
  countActivos.textContent = String(activos);
  countBajas.textContent = String(bajas);
}

function renderDirectorio() {
  const q = filtroTexto.trim().toLowerCase();

  const filtrados = participantes.filter((p) => {
    const coincideEstatus = filtroEstatus === "TODOS" || p.estatus === filtroEstatus;
    if (!coincideEstatus) return false;
    if (!q) return true;
    return (
      p.matricula.toLowerCase().includes(q) ||
      p.nombre_completo.toLowerCase().includes(q) ||
      p.grupo.toLowerCase().includes(q) ||
      String(p.semestre).includes(q)
    );
  });

  directorioCount.textContent = `Mostrando ${filtrados.length} de ${participantes.length} alumnos`;

  if (filtrados.length === 0) {
    tbodyDirectorio.innerHTML =
      '<tr><td colspan="5" class="empty-cell">No se encontraron participantes con los filtros aplicados.</td></tr>';
    return;
  }

  tbodyDirectorio.innerHTML = filtrados
    .map((p) => {
      const esActivo = p.estatus === ESTATUS_ACTIVO;
      const matEsc = escapeHtml(p.matricula);
      const nomEsc = escapeHtml(p.nombre_completo);
      const grpEsc = escapeHtml(p.grupo);
      const fechaBaja = formatearFecha(p.fecha_baja);

      const badge = esActivo
        ? '<span class="pill activo">ACTIVO</span>'
        : '<span class="pill baja">BAJA DEFINITIVA</span>';

      const accion = esActivo
        ? `<div class="actions">
             <button type="button" class="btn sm btn-editar" data-matricula="${matEsc}">Editar</button>
             <button type="button" class="btn sm danger btn-baja" data-matricula="${matEsc}">Dar de baja</button>
           </div>`
        : `<span class="baja-meta">Sin reingreso${fechaBaja ? ` · ${escapeHtml(fechaBaja)}` : ""}</span>`;

      return `
        <tr class="${esActivo ? "" : "is-baja"}">
          <th scope="row"><span class="${esActivo ? "" : "matricula-tachada"}">${matEsc}</span></th>
          <td data-label="Nombre">${nomEsc}</td>
          <td data-label="Sem / Grupo">${escapeHtml(p.semestre)}° / ${grpEsc}</td>
          <td data-label="Estatus">${badge}</td>
          <td data-label="Acción">${accion}</td>
        </tr>
      `;
    })
    .join("");
}

inputBuscar.addEventListener("input", (e) => {
  filtroTexto = e.target.value;
  renderDirectorio();
});

filterPills.forEach((btn) => {
  btn.addEventListener("click", () => {
    filtroEstatus = btn.dataset.estatus;
    filterPills.forEach((pill) => {
      pill.setAttribute("aria-pressed", String(pill === btn));
    });
    renderDirectorio();
  });
});

// =========================================================================
// Edición de datos académicos (Modal)
// =========================================================================
function abrirModalEditar(matricula) {
  const participante = participantes.find((p) => p.matricula === matricula);
  if (!participante || participante.estatus !== ESTATUS_ACTIVO) return;

  matriculaEnEdicion = participante.matricula;
  editMatricula.value = participante.matricula;
  editNombre.value = participante.nombre_completo;
  editSemestre.value = String(participante.semestre);
  editGrupo.value = participante.grupo;

  [editNombre, editSemestre, editGrupo].forEach((el) => setFieldError(el, false));
  alertaEditar.hidden = true;
  alertaEditar.textContent = "";
  modalEditar.showModal();
}

editGrupo.addEventListener("input", () => {
  const norm = normalizarGrupo(editGrupo.value);
  if (editGrupo.value !== norm) {
    editGrupo.value = norm;
  }
});

btnCancelarEditar.addEventListener("click", () => {
  modalEditar.close("cancel");
});

modalEditar.addEventListener("close", () => {
  modalEditar.returnValue = "";
  matriculaEnEdicion = null;
});

formEditar.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!matriculaEnEdicion) return;

  const nombre_completo = editNombre.value.trim();
  const semestre = Number(editSemestre.value);
  const grupo = normalizarGrupo(editGrupo.value);

  let valido = true;
  if (nombre_completo.length < 3 || nombre_completo.length > 100) {
    setFieldError(editNombre, true);
    valido = false;
  }
  if (!Number.isInteger(semestre) || semestre < 1 || semestre > 9) {
    setFieldError(editSemestre, true);
    valido = false;
  }
  if (grupo.length < 1 || grupo.length > 5) {
    setFieldError(editGrupo, true);
    valido = false;
  }
  if (!valido) {
    const firstErr = formEditar.querySelector('[aria-invalid="true"]');
    firstErr?.focus();
    return;
  }

  btnGuardarEditar.disabled = true;
  try {
    const response = await fetch(`${API_BASE}/${encodeURIComponent(matriculaEnEdicion)}`, {
      method: "PUT",
      headers: WRITE_HEADERS,
      body: JSON.stringify({ nombre_completo, semestre, grupo })
    });
    const payload = await response.json();

    if (!response.ok) {
      alertaEditar.textContent = payload.error || "No se pudieron guardar los cambios.";
      alertaEditar.hidden = false;
      return;
    }

    modalEditar.close("saved");
    await cargarParticipantes();
    showToast(`Datos de ${payload.nombre_completo} actualizados.`, "success");
  } catch {
    alertaEditar.textContent = "Error de conexión con la API al guardar cambios.";
    alertaEditar.hidden = false;
  } finally {
    btnGuardarEditar.disabled = false;
  }
});

// =========================================================================
// Baja definitiva (Modal)
// =========================================================================
function abrirModalBaja(matricula) {
  const participante = participantes.find((p) => p.matricula === matricula);
  if (!participante || participante.estatus !== ESTATUS_ACTIVO) return;

  matriculaEnBaja = participante.matricula;
  modalBajaNombre.textContent = participante.nombre_completo;
  modalBajaDetalle.textContent = `Matrícula ${participante.matricula} · ${participante.semestre}° / ${participante.grupo}`;
  inputMotivoBaja.value = "";
  setFieldError(inputMotivoBaja, false);
  alertaBaja.hidden = true;
  alertaBaja.textContent = "";
  btnConfirmarBaja.disabled = true;
  modalBaja.showModal();
}

inputMotivoBaja.addEventListener("input", () => {
  const tieneMotivo = inputMotivoBaja.value.trim().length > 0;
  btnConfirmarBaja.disabled = !tieneMotivo;
  if (tieneMotivo) {
    setFieldError(inputMotivoBaja, false);
  }
});

btnCancelarBaja.addEventListener("click", () => {
  modalBaja.close("cancel");
});

modalBaja.addEventListener("close", () => {
  modalBaja.returnValue = "";
  matriculaEnBaja = null;
});

formBaja.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!matriculaEnBaja) return;

  const motivo_baja = inputMotivoBaja.value.trim();
  if (!motivo_baja) {
    setFieldError(inputMotivoBaja, true);
    btnConfirmarBaja.disabled = true;
    inputMotivoBaja.focus();
    return;
  }

  btnConfirmarBaja.disabled = true;
  try {
    const response = await fetch(`${API_BASE}/${encodeURIComponent(matriculaEnBaja)}/baja`, {
      method: "POST",
      headers: WRITE_HEADERS,
      body: JSON.stringify({ motivo_baja })
    });
    const payload = await response.json();

    if (!response.ok) {
      alertaBaja.textContent = payload.error || "No se pudo registrar la baja definitiva.";
      alertaBaja.hidden = false;
      return;
    }

    modalBaja.close("confirmed");
    await cargarParticipantes();
    showToast(`Baja definitiva registrada para matrícula ${payload.matricula}.`, "danger");
  } catch {
    alertaBaja.textContent = "Error de conexión con la API al registrar la baja.";
    alertaBaja.hidden = false;
  } finally {
    btnConfirmarBaja.disabled = inputMotivoBaja.value.trim().length === 0;
  }
});

// Delegación de acciones en tabla
tbodyDirectorio.addEventListener("click", (e) => {
  const btnEditar = e.target.closest(".btn-editar");
  if (btnEditar) {
    abrirModalEditar(btnEditar.dataset.matricula);
    return;
  }

  const btnBaja = e.target.closest(".btn-baja");
  if (btnBaja) {
    abrirModalBaja(btnBaja.dataset.matricula);
  }
});

// Inicialización
cargarParticipantes();
