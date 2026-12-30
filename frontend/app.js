const API_URL = "http://127.0.0.1:8000";

const dom = {
  apiStatus: document.getElementById("api-status"),
  form: document.getElementById("inscripcion-form"),
  nombre: document.getElementById("nombre"),
  correo: document.getElementById("correo"),
  proyecto: document.getElementById("proyecto"),
  errorNombre: document.getElementById("error-nombre"),
  errorCorreo: document.getElementById("error-correo"),
  errorProyecto: document.getElementById("error-proyecto"),
  formFeedback: document.getElementById("form-feedback"),
  submitBtn: document.getElementById("submit-btn"),
  submitText: document.querySelector("#submit-btn .btn-text"),
  totalCount: document.getElementById("total-count"),
  listContainer: document.getElementById("list-container"),
  refreshBtn: document.getElementById("refresh-btn"),
  toastContainer: document.getElementById("toast-container"),
  chips: document.querySelectorAll(".chip"),
};

// ---------- Utilities ----------

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function formatDate(isoString) {
  if (!isoString) return "Fecha no disponible";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getBadgeClass(proyecto) {
  const lower = String(proyecto ?? "").toLowerCase();
  if (lower.includes("ia") || lower.includes("ai") || lower.includes("ciber") || lower.includes("seguridad")) {
    return "badge-red";
  }
  return "badge-green";
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span aria-hidden="true">${type === "success" ? "●" : "▲"}</span>
    <span>${escapeHtml(message)}</span>
  `;
  dom.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("leaving");
    toast.addEventListener("animationend", () => toast.remove(), { once: true });
  }, 3800);
}

function setFormFeedback(message, type) {
  if (!message) {
    dom.formFeedback.hidden = true;
    dom.formFeedback.className = "form-feedback";
    dom.formFeedback.textContent = "";
    return;
  }
  dom.formFeedback.hidden = false;
  dom.formFeedback.className = `form-feedback ${type}`;
  dom.formFeedback.textContent = message;
}

function setLoadingButton(isLoading) {
  dom.submitBtn.disabled = isLoading;
  dom.submitBtn.classList.toggle("loading", isLoading);
  dom.submitText.textContent = isLoading ? "Registrando..." : "Registrar inscripción";
}

// ---------- API Health Check ----------

async function checkApiHealth() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${API_URL}/health`, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const isOk = data && data.status === "ok";

    updateApiBadge(isOk);
    return isOk;
  } catch {
    updateApiBadge(false);
    return false;
  }
}

function updateApiBadge(online) {
  dom.apiStatus.classList.remove("status-checking", "status-online", "status-offline");
  const label = dom.apiStatus.querySelector(".status-label");
  if (online) {
    dom.apiStatus.classList.add("status-online");
    label.textContent = "API Online";
  } else {
    dom.apiStatus.classList.add("status-offline");
    label.textContent = "API Offline";
  }
}

// ---------- Render Items ----------

function renderState(title, desc, isError = false) {
  dom.listContainer.innerHTML = `
    <div class="state-box ${isError ? "state-error" : ""}">
      <p class="state-title">${escapeHtml(title)}</p>
      <p class="state-desc">${escapeHtml(desc)}</p>
    </div>
  `;
}

function renderItems(items) {
  dom.totalCount.textContent = String(items.length);

  if (!items.length) {
    renderState(
      "Aún no hay inscripciones",
      "Sé la primera persona en registrarte usando el formulario de la izquierda."
    );
    return;
  }

  dom.listContainer.innerHTML = items
    .map((item, idx) => {
      const badgeClass = getBadgeClass(item.proyecto);
      const delay = Math.min(idx * 0.045, 0.35);
      return `
        <article class="item-card" style="animation-delay: ${delay}s">
          <div class="item-top">
            <h3 class="item-name">${escapeHtml(item.nombre)}</h3>
            <span class="project-badge ${badgeClass}">${escapeHtml(item.proyecto)}</span>
          </div>
          <div class="item-meta">
            <span class="item-email">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect width="20" height="16" x="2" y="4" rx="2"/>
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
              </svg>
              ${escapeHtml(item.correo)}
            </span>
            <time class="item-date" datetime="${escapeHtml(item.creado_en)}">
              ${escapeHtml(formatDate(item.creado_en))}
            </time>
          </div>
        </article>
      `;
    })
    .join("");
}

// ---------- Load Items (GET /items) ----------

async function loadItems() {
  dom.refreshBtn.classList.add("spinning");
  try {
    const res = await fetch(`${API_URL}/items`);
    if (!res.ok) {
      throw new Error(`No se pudo cargar la lista (HTTP ${res.status})`);
    }
    const items = await res.json();
    if (!Array.isArray(items)) {
      throw new Error("Formato de respuesta inesperado del servidor.");
    }
    renderItems(items);
  } catch (err) {
    dom.totalCount.textContent = "—";
    renderState(
      "No pudimos conectar con el servidor",
      `Verifica que el backend esté corriendo en ${API_URL} e inténtalo de nuevo.`,
      true
    );
    console.error("Error cargando inscripciones:", err);
  } finally {
    dom.refreshBtn.classList.remove("spinning");
  }
}

// ---------- Form Validation ----------

function clearFieldErrors() {
  [dom.errorNombre, dom.errorCorreo, dom.errorProyecto].forEach((el) => (el.textContent = ""));
  [dom.nombre, dom.correo, dom.proyecto].forEach((el) => el.classList.remove("invalid"));
}

function validateForm() {
  clearFieldErrors();
  let isValid = true;

  const nombre = dom.nombre.value.trim();
  const correo = dom.correo.value.trim();
  const proyecto = dom.proyecto.value.trim();

  if (nombre.length < 2) {
    dom.errorNombre.textContent = "Ingresa un nombre válido (mínimo 2 caracteres).";
    dom.nombre.classList.add("invalid");
    isValid = false;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(correo)) {
    dom.errorCorreo.textContent = "Ingresa un correo electrónico válido.";
    dom.correo.classList.add("invalid");
    isValid = false;
  }

  if (proyecto.length < 2) {
    dom.errorProyecto.textContent = "Selecciona o escribe un proyecto.";
    dom.proyecto.classList.add("invalid");
    isValid = false;
  }

  return isValid ? { nombre, correo, proyecto } : null;
}

// ---------- Submit Form (POST /items) ----------

async function handleSubmit(event) {
  event.preventDefault();
  setFormFeedback("", "");

  const payload = validateForm();
  if (!payload) return;

  setLoadingButton(true);
  try {
    const res = await fetch(`${API_URL}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      let detail = `Error del servidor (HTTP ${res.status}).`;
      try {
        const errData = await res.json();
        if (errData && errData.detail) {
          detail = typeof errData.detail === "string"
            ? errData.detail
            : "Revisa los datos ingresados e inténtalo nuevamente.";
        }
      } catch {
        // Ignore JSON parse error
      }
      throw new Error(detail);
    }

    await res.json();
    dom.form.reset();
    dom.chips.forEach((c) => c.classList.remove("active"));
    setFormFeedback("¡Inscripción registrada correctamente!", "success");
    showToast("Inscripción registrada con éxito", "success");
    updateApiBadge(true);
    await loadItems();
  } catch (err) {
    const message = err.message === "Failed to fetch"
      ? `No se pudo conectar con la API en ${API_URL}.`
      : err.message;
    setFormFeedback(message, "error");
    showToast(message, "error");
    if (err.message === "Failed to fetch") {
      updateApiBadge(false);
    }
  } finally {
    setLoadingButton(false);
  }
}

// ---------- Events & Init ----------

dom.form.addEventListener("submit", handleSubmit);
dom.refreshBtn.addEventListener("click", async () => {
  await Promise.all([checkApiHealth(), loadItems()]);
});

dom.chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    dom.proyecto.value = chip.dataset.project;
    dom.proyecto.classList.remove("invalid");
    dom.errorProyecto.textContent = "";
    dom.chips.forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    dom.proyecto.focus();
  });
});

dom.proyecto.addEventListener("input", () => {
  const val = dom.proyecto.value.trim().toLowerCase();
  dom.chips.forEach((c) => {
    c.classList.toggle("active", c.dataset.project.toLowerCase() === val);
  });
});

// Initial load
checkApiHealth();
loadItems();
