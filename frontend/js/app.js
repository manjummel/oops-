const API_BASE = "/api";

const els = {
  banner: document.getElementById("status-banner"),
  parseForm: document.getElementById("parse-form"),
  plainText: document.getElementById("plain-text"),
  parseError: document.getElementById("parse-error"),
  parseBtn: document.getElementById("parse-btn"),
  taskForm: document.getElementById("task-form"),
  formTitle: document.getElementById("form-title"),
  draftNotice: document.getElementById("draft-notice"),
  taskId: document.getElementById("task-id"),
  title: document.getElementById("title"),
  description: document.getElementById("description"),
  deadline: document.getElementById("deadline"),
  importance: document.getElementById("importance"),
  effortHours: document.getElementById("effortHours"),
  formError: document.getElementById("form-error"),
  saveBtn: document.getElementById("save-btn"),
  cancelEditBtn: document.getElementById("cancel-edit-btn"),
  refreshBtn: document.getElementById("refresh-btn"),
  taskList: document.getElementById("task-list"),
  planForm: document.getElementById("plan-form"),
  availableHours: document.getElementById("available-hours"),
  planBtn: document.getElementById("plan-btn"),
  planError: document.getElementById("plan-error"),
  planOutput: document.getElementById("plan-output")
};

let cachedTasks = [];

function showBanner(message, type = "info") {
  els.banner.textContent = message;
  els.banner.className = `banner ${type}`;
}

function hideBanner() {
  els.banner.className = "banner hidden";
  els.banner.textContent = "";
}

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok || (body && body.success === false)) {
    const msg = (body && body.message) || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return body && body.data !== undefined ? body.data : body;
}

function validateTaskInput({ title, deadline, importance, effortHours }) {
  if (!title.trim()) return "Title is required.";
  if (!Number.isInteger(importance) || importance < 1 || importance > 5) {
    return "Importance must be a whole number from 1 to 5.";
  }
  if (Number.isNaN(effortHours) || effortHours < 0) {
    return "Effort hours must be 0 or greater.";
  }
  if (deadline) {
    const validFormat = /^\d{4}-\d{2}-\d{2}$/.test(deadline);
    const parsed = new Date(`${deadline}T00:00:00`);
    if (!validFormat || Number.isNaN(parsed.getTime())) {
      return "Deadline must be a valid date (YYYY-MM-DD).";
    }
  }
  return "";
}

function getDeadlineBadge(task) {
  let status = task.deadlineStatus;
  if (!status) {
    if (!task.deadline) status = "NO_DEADLINE";
    else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const due = new Date(`${task.deadline}T00:00:00`);
      const diffDays = Math.round((due - today) / 86400000);
      if (diffDays < 0) status = "OVERDUE";
      else if (diffDays <= 2) status = "DUE_SOON";
      else status = "ON_TRACK";
    }
  }
  const map = {
    OVERDUE: ["Overdue", "badge-overdue"],
    DUE_TODAY: ["Due Today", "badge-due-soon"],
    DUE_SOON: ["Due Soon", "badge-due-soon"],
    ON_TRACK: ["On Track", "badge-on-track"],
    NO_DEADLINE: ["No Deadline", "badge-no-deadline"]
  };
  return map[status] || ["No Deadline", "badge-no-deadline"];
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text == null ? "" : String(text);
  return div.innerHTML;
}

function renderTasks(tasks) {
  cachedTasks = Array.isArray(tasks) ? tasks : [];
  if (cachedTasks.length === 0) {
    els.taskList.innerHTML = `<p class="muted">No tasks yet. Add one above.</p>`;
    return;
  }

  els.taskList.innerHTML = cachedTasks.map((t) => {
    const isDone = t.status === "DONE";
    const [dlLabel, dlClass] = getDeadlineBadge(t);
    const score = typeof t.priorityScore === "number" ? t.priorityScore.toFixed(1) : "—";
    return `
      <div class="task-item ${isDone ? "done" : ""}">
        <div>
          <div class="task-title">
            ${escapeHtml(t.title)}
            <span class="badge badge-score">Score: ${score}</span>
            <span class="badge ${dlClass}">${dlLabel}</span>
          </div>
          <div class="task-meta">
            Importance: ${escapeHtml(t.importance)}/5 |
            Effort: ${escapeHtml(t.effortHours)}h |
            Deadline: ${t.deadline ? escapeHtml(t.deadline) : "None"} |
            Status: ${escapeHtml(t.status || "PENDING")}
          </div>
          ${t.description ? `<div class="task-meta">${escapeHtml(t.description)}</div>` : ""}
          ${t.explanation ? `<p class="task-explanation">${escapeHtml(t.explanation)}</p>` : ""}
        </div>
        <div class="task-actions">
          ${!isDone ? `<button class="btn btn-sm btn-primary" data-action="done" data-id="${t.id}">Done</button>` : ""}
          <button class="btn btn-sm btn-ghost" data-action="edit" data-id="${t.id}">Edit</button>
          <button class="btn btn-sm btn-danger" data-action="delete" data-id="${t.id}">Delete</button>
        </div>
      </div>
    `;
  }).join("");
}

async function loadTasks() {
  els.refreshBtn.disabled = true;
  try {
    const tasks = await apiRequest("/tasks");
    renderTasks(tasks);
  } catch (err) {
    els.taskList.innerHTML = `<p class="error-text">${escapeHtml(err.message)}</p>`;
  } finally {
    els.refreshBtn.disabled = false;
  }
}

function resetForm() {
  els.taskId.value = "";
  els.taskForm.reset();
  els.importance.value = "3";
  els.effortHours.value = "1";
  els.formTitle.textContent = "Add Task";
  els.saveBtn.textContent = "Save Task";
  els.cancelEditBtn.classList.add("hidden");
  els.draftNotice.classList.add("hidden");
  els.formError.textContent = "";
}

function fillForm(task, isDraft = false) {
  els.taskId.value = isDraft ? "" : (task.id ?? "");
  els.title.value = task.title || "";
  els.description.value = task.description || "";
  els.deadline.value = task.deadline || "";
  els.importance.value = task.importance ?? 3;
  els.effortHours.value = task.effortHours ?? 1;
  els.formError.textContent = "";
  if (isDraft) {
    els.draftNotice.classList.remove("hidden");
    els.formTitle.textContent = "Review Extracted Draft";
    els.saveBtn.textContent = "Confirm & Save";
    els.cancelEditBtn.classList.remove("hidden");
  } else {
    els.draftNotice.classList.add("hidden");
    els.formTitle.textContent = "Edit Task";
    els.saveBtn.textContent = "Update Task";
    els.cancelEditBtn.classList.remove("hidden");
  }
}

els.parseForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  els.parseError.textContent = "";
  hideBanner();
  const text = els.plainText.value.trim();
  if (!text) {
    els.parseError.textContent = "Please enter a task description.";
    return;
  }
  els.parseBtn.disabled = true;
  els.parseBtn.textContent = "Extracting...";
  try {
    const draft = await apiRequest("/tasks/parse", {
      method: "POST",
      body: JSON.stringify({ text })
    });
    fillForm(draft, true);
    showBanner("Draft extracted. Review and save the task.", "info");
  } catch (err) {
    els.parseError.textContent = err.message;
  } finally {
    els.parseBtn.disabled = false;
    els.parseBtn.textContent = "Extract Task Draft";
  }
});

els.taskForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  els.formError.textContent = "";
  hideBanner();

  const payload = {
    title: els.title.value.trim(),
    description: els.description.value.trim(),
    deadline: els.deadline.value ? els.deadline.value : null,
    importance: Number(els.importance.value),
    effortHours: Number(els.effortHours.value)
  };

  const error = validateTaskInput(payload);
  if (error) {
    els.formError.textContent = error;
    return;
  }

  const id = els.taskId.value;
  els.saveBtn.disabled = true;
  try {
    if (id) {
      await apiRequest(`/tasks/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      showBanner("Task updated.", "success");
    } else {
      await apiRequest("/tasks", { method: "POST", body: JSON.stringify(payload) });
      showBanner("Task saved.", "success");
    }
    resetForm();
    await loadTasks();
  } catch (err) {
    els.formError.textContent = err.message;
  } finally {
    els.saveBtn.disabled = false;
  }
});

els.cancelEditBtn.addEventListener("click", resetForm);
els.refreshBtn.addEventListener("click", loadTasks);

els.taskList.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const action = btn.dataset.action;
  hideBanner();

  if (action === "edit") {
    const task = cachedTasks.find((t) => t.id === id);
    if (task) fillForm(task, false);
    return;
  }

  btn.disabled = true;
  try {
    if (action === "done") {
      await apiRequest(`/tasks/${id}/done`, { method: "POST" });
      showBanner("Task marked as done.", "success");
    } else if (action === "delete") {
      await apiRequest(`/tasks/${id}`, { method: "DELETE" });
      showBanner("Task deleted.", "success");
    }
    await loadTasks();
  } catch (err) {
    showBanner(err.message, "error");
    btn.disabled = false;
  }
});

els.planForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  els.planError.textContent = "";
  hideBanner();

  const hours = Number(els.availableHours.value);
  if (Number.isNaN(hours) || hours < 0) {
    els.planError.textContent = "Available hours must be 0 or greater.";
    return;
  }

  els.planBtn.disabled = true;
  els.planOutput.innerHTML = `<p class="muted">Generating plan...</p>`;
  try {
    const plan = await apiRequest("/plan", {
      method: "POST",
      body: JSON.stringify({ availableHours: hours })
    });
    const scheduled = plan.scheduledTasks || [];
    const skipped = plan.skippedTasks || [];
    const total = typeof plan.totalHoursUsed === "number" ? plan.totalHoursUsed.toFixed(1) : "0";

    els.planOutput.innerHTML = `
      <p><strong>Total Hours Used:</strong> ${total} / ${hours}</p>
      <strong>Scheduled Tasks (${scheduled.length}):</strong>
      ${scheduled.length
        ? `<ul class="plan-list">${scheduled.map((t) => `<li>${escapeHtml(t.title)} (${escapeHtml(t.effortHours)}h)</li>`).join("")}</ul>`
        : `<p class="muted">No tasks fit in the available hours.</p>`}
      ${skipped.length
        ? `<strong>Skipped Tasks (${skipped.length}):</strong>
           <ul class="plan-list">${skipped.map((t) => `<li>${escapeHtml(t.title)} (${escapeHtml(t.effortHours)}h)</li>`).join("")}</ul>`
        : ""}
    `;
  } catch (err) {
    els.planError.textContent = err.message;
    els.planOutput.innerHTML = "";
  } finally {
    els.planBtn.disabled = false;
  }
});

loadTasks();
