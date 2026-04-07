/* =========================
   To-Do List System (Vanilla JS)
   UPDATED: Grouped by Due Date (Newest First)
========================= */

const STORAGE_KEY = "todo_tasks_v1";

// UI Elements
const taskTbody      = document.getElementById("taskTbody");
const emptyState     = document.getElementById("emptyState");

const openModalBtn   = document.getElementById("openModalBtn");
const modalBackdrop  = document.getElementById("modalBackdrop");
const closeModalBtn  = document.getElementById("closeModalBtn");
const cancelBtn      = document.getElementById("cancelBtn");

const taskForm       = document.getElementById("taskForm");
const modalTitle     = document.getElementById("modalTitle");
const taskIdInput    = document.getElementById("taskId");
const titleInput     = document.getElementById("titleInput");
const descInput      = document.getElementById("descInput");
const dueInput       = document.getElementById("dueInput");
const prioritySelect = document.getElementById("prioritySelect");
const statusSelect   = document.getElementById("statusSelect");

const searchInput    = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const filterSelect   = document.getElementById("filterSelect");
const sortSelect     = document.getElementById("sortSelect");
const resetBtn       = document.getElementById("resetBtn");
const clearAllBtn    = document.getElementById("clearAllBtn");

const sumTotal       = document.getElementById("sumTotal");
const sumPending     = document.getElementById("sumPending");
const sumCompleted   = document.getElementById("sumCompleted");
const sumOverdue     = document.getElementById("sumOverdue");

// App State
let tasks = loadTasks();

// Helpers
function uid() {
  return "t_" + Math.random().toString(16).slice(2) + "_" + Date.now().toString(16);
}

function todayISO() {
  const d = new Date();
  return d.toISOString().split("T")[0];
}

function isOverdue(task) {
  if (!task.dueDate) return false;
  if (task.status === "completed") return false;
  return task.dueDate < todayISO();
}

function priorityLabel(p) {
  return p === "high" ? "High" : p === "medium" ? "Medium" : "Low";
}

function priorityRank(p) {
  return p === "high" ? 3 : p === "medium" ? 2 : 1;
}

function statusLabel(s) {
  return s === "completed" ? "Completed" : "Pending";
}

// Format Date
function formatDate(dateStr) {
  if (!dateStr || dateStr === "No Due Date") return "No Due Date";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

// Group Tasks
function groupTasksByDate(taskList) {
  const groups = {};
  taskList.forEach(task => {
    const date = task.dueDate || "No Due Date";
    if (!groups[date]) groups[date] = [];
    groups[date].push(task);
  });
  return groups;
}

// Storage
function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// Modal
function openModal(mode = "add", task = null) {
  modalBackdrop.classList.remove("hidden");
  dueInput.min = todayISO();

  if (mode === "edit" && task) {
    modalTitle.textContent = "Edit Task";
    taskIdInput.value = task.id;
    titleInput.value = task.title;
    descInput.value = task.description || "";
    dueInput.value = task.dueDate || "";
    prioritySelect.value = task.priority || "medium";
    statusSelect.value = task.status || "pending";
  } else {
    modalTitle.textContent = "Add New Task";
    taskIdInput.value = "";
    titleInput.value = "";
    descInput.value = "";
    dueInput.value = "";
    prioritySelect.value = "medium";
    statusSelect.value = "pending";
  }

  setTimeout(() => titleInput.focus(), 0);
}

function closeModal() {
  modalBackdrop.classList.add("hidden");
}

// Filter/Search/Sort
function getVisibleTasks() {
  const q = searchInput.value.toLowerCase().trim();
  const filter = filterSelect.value;
  const sort = sortSelect.value;

  let list = [...tasks];

  if (q) {
    list = list.filter(t =>
      t.title.toLowerCase().includes(q) ||
      (t.description || "").toLowerCase().includes(q)
    );
  }

  if (filter === "pending") list = list.filter(t => t.status === "pending");
  if (filter === "completed") list = list.filter(t => t.status === "completed");
  if (filter === "overdue") list = list.filter(t => isOverdue(t));

  list.sort((a, b) => {
    if (sort === "created_desc") return b.createdAt - a.createdAt;
    if (sort === "created_asc") return a.createdAt - b.createdAt;

    if (sort === "due_asc") return (a.dueDate || "").localeCompare(b.dueDate || "");
    if (sort === "due_desc") return (b.dueDate || "").localeCompare(a.dueDate || "");

    if (sort === "priority_desc") return priorityRank(b.priority) - priorityRank(a.priority);
    if (sort === "priority_asc") return priorityRank(a.priority) - priorityRank(b.priority);

    return 0;
  });

  return list;
}

// 🔥 Render (Newest Date First)
function render() {
  const list = getVisibleTasks();
  taskTbody.innerHTML = "";
  emptyState.style.display = list.length ? "none" : "block";

  const grouped = groupTasksByDate(list);

  Object.keys(grouped)
    .sort((a, b) => b.localeCompare(a)) // ✅ THIS IS THE CHANGE
    .forEach(date => {

      const headerRow = document.createElement("tr");
      headerRow.innerHTML = `
        <td colspan="6" style="background: rgba(30,144,255,0.15); font-weight:bold;">
          📅 ${formatDate(date)}
        </td>
      `;
      taskTbody.appendChild(headerRow);

      grouped[date].forEach(task => {
        const tr = document.createElement("tr");

        const overdue = isOverdue(task);
        if (task.status === "completed") tr.classList.add("row-done");
        if (overdue) tr.style.background = "rgba(255,59,59,0.08)";

        tr.innerHTML = `
          <td><strong>${escapeHtml(task.title)}</strong></td>
          <td>${escapeHtml(task.description || "")}</td>
          <td>${task.dueDate || "-"}</td>
          <td><span class="badge blue">${priorityLabel(task.priority)}</span></td>
          <td><span class="badge ${overdue ? "danger" : task.status === "completed" ? "gray" : "blue"}">
            ${overdue ? "Overdue" : statusLabel(task.status)}
          </span></td>
          <td>
            <div class="action-btns">
              <button class="icon-btn" data-action="edit" data-id="${task.id}">✏</button>
              <button class="icon-btn" data-action="delete" data-id="${task.id}">🗑</button>
              ${
                task.status === "completed"
                  ? `<button class="icon-btn" data-action="undo" data-id="${task.id}">↺</button>`
                  : `<button class="icon-btn" data-action="done" data-id="${task.id}">✓</button>`
              }
            </div>
          </td>
        `;
        taskTbody.appendChild(tr);
      });
    });

  renderSummary();
}

function renderSummary() {
  sumTotal.textContent = tasks.length;
  sumCompleted.textContent = tasks.filter(t => t.status === "completed").length;
  sumPending.textContent = tasks.filter(t => t.status === "pending").length;
  sumOverdue.textContent = tasks.filter(isOverdue).length;
}

// Escape
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    "\"":"&quot;",
    "'":"&#39;"
  }[s]));
}

// Actions
taskForm.onsubmit = e => {
  e.preventDefault();

  const id = taskIdInput.value.trim();
  const title = titleInput.value.trim();
  if (!title) return alert("Task Title is required.");

  const data = {
    title,
    description: descInput.value.trim(),
    dueDate: dueInput.value || "",
    priority: prioritySelect.value,
    status: statusSelect.value
  };

  if (id) {
    const i = tasks.findIndex(t => t.id === id);
    if (i !== -1) tasks[i] = { ...tasks[i], ...data };
  } else {
    tasks.unshift({ id: uid(), ...data, createdAt: Date.now() });
  }

  saveTasks();
  closeModal();
  render();
};

taskTbody.onclick = e => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const { action, id } = btn.dataset;
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  if (action === "edit") openModal("edit", task);
  if (action === "delete" && confirm("Delete this task?")) {
    tasks = tasks.filter(t => t.id !== id);
  }
  if (action === "done") task.status = "completed";
  if (action === "undo") task.status = "pending";

  saveTasks();
  render();
};

// Controls
openModalBtn.onclick = () => openModal();
closeModalBtn.onclick = cancelBtn.onclick = closeModal;

searchInput.oninput = filterSelect.onchange = sortSelect.onchange = render;

clearSearchBtn.onclick = () => {
  searchInput.value = "";
  render();
};

resetBtn.onclick = () => {
  searchInput.value = "";
  filterSelect.value = "all";
  sortSelect.value = "created_desc";
  render();
};

clearAllBtn.onclick = () => {
  if (confirm("Delete ALL tasks?")) {
    tasks = [];
    saveTasks();
    render();
  }
};

// Init
render();