
// ===================================
// NOTESPACE MAIN APPLICATION
// ===================================

const currentUserId = localStorage.getItem("notespace_session");

if (!currentUserId) {
    window.location.href = "index.html";
}

const users = JSON.parse(localStorage.getItem("notespace_users") || "[]");
const currentUser = users.find(user => user.id === currentUserId);

if (!currentUser) {
    localStorage.removeItem("notespace_session");
    window.location.href = "index.html";
}

const dataKey = "notespace_data_" + currentUserId;

let appData = JSON.parse(localStorage.getItem(dataKey) || "{}");

appData.notes ||= [];
appData.folders ||= [];
appData.tasks ||= [];

let taskFilter = "all";
let calendarDate = new Date();

// ===================================
// SAVE DATA
// ===================================

function saveData() {
    localStorage.setItem(dataKey, JSON.stringify(appData));
}

// ===================================
// ELEMENT HELPERS
// ===================================

function element(id) {
    return document.getElementById(id);
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatDate(date) {
    return new Date(date).toLocaleDateString();
}

// ===================================
// USER AND LOGOUT
// ===================================

if (element("userName")) {
    element("userName").textContent = currentUser.name;
}

if (element("userAvatar")) {
    element("userAvatar").textContent = currentUser.name.charAt(0).toUpperCase();
}

if (element("logoutBtn")) {
    element("logoutBtn").addEventListener("click", () => {
        localStorage.removeItem("notespace_session");
        window.location.href = "index.html";
    });
}

// ===================================
// DARK AND LIGHT MODE
// ===================================

const savedTheme = localStorage.getItem("notespace_theme");

if (savedTheme === "dark") {
    document.body.classList.add("dark");
}

function updateThemeButton() {
    const button = element("themeToggle");

    if (button) {
        button.textContent = document.body.classList.contains("dark")
            ? "☀️ Light Mode"
            : "🌙 Dark Mode";
    }
}

updateThemeButton();

if (element("themeToggle")) {
    element("themeToggle").addEventListener("click", () => {
        document.body.classList.toggle("dark");

        localStorage.setItem(
            "notespace_theme",
            document.body.classList.contains("dark") ? "dark" : "light"
        );

        updateThemeButton();
    });
}

// ===================================
// NOTES
// ===================================

function getActiveNotes() {
    return appData.notes.filter(note => !note.trashed);
}

function renderNotes() {
    const container = element("notesContainer");
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const filter = params.get("filter");

    let notes = [...appData.notes];

    if (filter === "favorites") {
        notes = notes.filter(note => note.favorite && !note.trashed);
        element("notesHeading").textContent = "Favorites";
    } else if (filter === "trash") {
        notes = notes.filter(note => note.trashed);
        element("notesHeading").textContent = "Trash";
    } else {
        notes = notes.filter(note => !note.trashed);
    }

    const query = element("noteSearch")?.value.toLowerCase() || "";
    const folder = element("folderFilter")?.value || "";
    const sort = element("sortNotes")?.value || "newest";

    notes = notes.filter(note =>
        (note.title + " " + note.content + " " + (note.tags || []).join(" "))
            .toLowerCase().includes(query)
    );

    if (folder) {
        notes = notes.filter(note => note.folder === folder);
    }

    if (sort === "newest") {
        notes.sort((a, b) => b.updatedAt - a.updatedAt);
    } else if (sort === "oldest") {
        notes.sort((a, b) => a.updatedAt - b.updatedAt);
    } else {
        notes.sort((a, b) => a.title.localeCompare(b.title));
    }

    if (!notes.length) {
        container.innerHTML = `
            <div class="note-card">
                <h3>No notes found</h3>
                <p>Create a new note to get started.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = notes.map(note => `
        <article class="note-card">
            <h3>${escapeHTML(note.title || "Untitled")}</h3>

            <p>${escapeHTML(
                note.content.replace(/<[^>]*>/g, " ").slice(0, 150)
            )}</p>

            <div class="note-card-footer">
                <span>${formatDate(note.updatedAt)}</span>

                <div class="note-actions">
                    ${!note.trashed ? `
                        <button data-action="favorite" data-id="${note.id}">
                            ${note.favorite ? "⭐" : "☆"}
                        </button>
                        <button data-action="edit" data-id="${note.id}">✏️</button>
                    ` : `
                        <button data-action="restore" data-id="${note.id}">↩️</button>
                    `}

                    <button data-action="delete" data-id="${note.id}">
                        ${note.trashed ? "❌" : "🗑️"}
                    </button>
                </div>
            </div>
        </article>
    `).join("");
}

function openEditor(note = null) {
    if (!element("editorOverlay")) return;

    element("editorOverlay").classList.remove("hidden");

    element("editorHeading").textContent = note ? "Edit Note" : "Create Note";

    element("editNoteId").value = note?.id || "";
    element("noteTitle").value = note?.title || "";
    element("noteContent").innerHTML = note?.content || "";
    element("noteFolder").value = note?.folder || "";
    element("noteTags").value = (note?.tags || []).join(", ");
}

function closeEditor() {
    element("editorOverlay")?.classList.add("hidden");
}

function saveNote() {
    const title = element("noteTitle").value.trim();
    const content = element("noteContent").innerHTML;
    const id = element("editNoteId").value;

    if (!title && !content.trim()) {
        alert("Please enter a note title or content.");
        return;
    }

    const existing = appData.notes.find(note => note.id === id);

    const note = {
        id: id || crypto.randomUUID(),
        title: title || "Untitled",
        content,
        folder: element("noteFolder").value,
        tags: element("noteTags").value
            .split(",")
            .map(tag => tag.trim())
            .filter(Boolean),
        favorite: existing?.favorite || false,
        trashed: false,
        createdAt: existing?.createdAt || Date.now(),
        updatedAt: Date.now()
    };

    if (existing) {
        Object.assign(existing, note);
    } else {
        appData.notes.push(note);
    }

    saveData();
    closeEditor();
    renderNotes();
    renderDashboard();
    renderCalendar();
}

if (element("createNoteBtn")) {
    element("createNoteBtn").addEventListener("click", () => openEditor());
}

if (element("closeEditor")) {
    element("closeEditor").addEventListener("click", closeEditor);
}

if (element("saveNoteBtn")) {
    element("saveNoteBtn").addEventListener("click", saveNote);
}

if (element("notesContainer")) {
    element("notesContainer").addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const note = appData.notes.find(
            item => item.id === button.dataset.id
        );

        if (!note) return;

        switch (button.dataset.action) {
            case "edit":
                openEditor(note);
                break;

            case "favorite":
                note.favorite = !note.favorite;
                break;

            case "delete":
                if (note.trashed) {
                    appData.notes = appData.notes.filter(item => item.id !== note.id);
                } else {
                    note.trashed = true;
                }
                break;

            case "restore":
                note.trashed = false;
                break;
        }

        saveData();
        renderNotes();
        renderDashboard();
    });
}

// ===================================
// EDITOR FORMATTING
// ===================================

document.querySelectorAll("[data-command]").forEach(button => {
    button.addEventListener("click", () => {
        const command = button.dataset.command;
        const value = button.dataset.value || null;

        element("noteContent").focus();

        document.execCommand(command, false, value);
    });
});

// ===================================
// SEARCH AND FILTER
// ===================================

["noteSearch", "folderFilter", "sortNotes"].forEach(id => {
    element(id)?.addEventListener("input", renderNotes);
    element(id)?.addEventListener("change", renderNotes);
});

if (element("globalSearch")) {
    element("globalSearch").addEventListener("input", event => {
        window.location.href =
            "notes.html?q=" + encodeURIComponent(event.target.value);
    });
}

// ===================================
// FOLDERS
// ===================================

function renderFolders() {
    const selects = [
        element("folderFilter"),
        element("noteFolder")
    ].filter(Boolean);

    selects.forEach(select => {
        const selected = select.value;

        const defaultOption = select.id === "folderFilter"
            ? '<option value="">All folders</option>'
            : '<option value="">No folder</option>';

        select.innerHTML = defaultOption +
            appData.folders.map(folder =>
                `<option value="${escapeHTML(folder.id)}">${escapeHTML(folder.name)}</option>`
            ).join("");

        select.value = selected;
    });
}

// ===================================
// TASKS
// ===================================

function renderTasks() {
    const container = element("taskList");
    if (!container) return;

    let tasks = [...appData.tasks];

    if (taskFilter === "active") {
        tasks = tasks.filter(task => !task.completed);
    }

    if (taskFilter === "completed") {
        tasks = tasks.filter(task => task.completed);
    }

    if (!tasks.length) {
        container.innerHTML = `
            <div class="note-card">
                <p>No tasks yet.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = tasks.map(task => `
        <div class="task-item ${task.completed ? "completed" : ""}">
            <input
                type="checkbox"
                data-task-check="${task.id}"
                ${task.completed ? "checked" : ""}
            >

            <span class="task-title">${escapeHTML(task.title)}</span>

            <span class="task-priority">
                ${escapeHTML(task.priority)}
                ${task.dueDate ? " · " + escapeHTML(task.dueDate) : ""}
            </span>

            <button class="delete-task" data-task-delete="${task.id}">
                Delete
            </button>
        </div>
    `).join("");
}

if (element("addTaskBtn")) {
    element("addTaskBtn").addEventListener("click", () => {
        const title = element("taskInput").value.trim();

        if (!title) {
            alert("Enter a task first.");
            return;
        }

        appData.tasks.push({
            id: crypto.randomUUID(),
            title,
            priority: element("taskPriority").value,
            dueDate: element("taskDue").value,
            completed: false
        });

        element("taskInput").value = "";

        saveData();
        renderTasks();
        renderDashboard();
    });
}

if (element("taskList")) {
    element("taskList").addEventListener("change", event => {
        const id = event.target.dataset.taskCheck;
        if (!id) return;

        const task = appData.tasks.find(item => item.id === id);

        if (task) {
            task.completed = event.target.checked;
            saveData();
            renderTasks();
            renderDashboard();
        }
    });

    element("taskList").addEventListener("click", event => {
        const id = event.target.dataset.taskDelete;
        if (!id) return;

        appData.tasks = appData.tasks.filter(task => task.id !== id);

        saveData();
        renderTasks();
        renderDashboard();
    });
}

document.querySelectorAll("[data-task-filter]").forEach(button => {
    button.addEventListener("click", () => {
        taskFilter = button.dataset.taskFilter;

        document.querySelectorAll("[data-task-filter]").forEach(item =>
            item.classList.toggle("active", item === button)
        );

        renderTasks();
    });
});

// ===================================
// DASHBOARD
// ===================================

function renderDashboard() {
    if (element("totalNotes")) {
        element("totalNotes").textContent = getActiveNotes().length;
        element("totalFolders").textContent = appData.folders.length;
        element("totalFavorites").textContent =
            getActiveNotes().filter(note => note.favorite).length;

        element("totalTasks").textContent =
            appData.tasks.filter(task => !task.completed).length;
    }

    if (element("recentNotes")) {
        const notes = getActiveNotes()
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .slice(0, 6);

        element("recentNotes").innerHTML = notes.map(note => `
            <article class="note-card">
                <h3>${escapeHTML(note.title)}</h3>
                <p>${escapeHTML(note.content.replace(/<[^>]*>/g, " ").slice(0, 100))}</p>
                <div class="note-card-footer">
                    <span>${formatDate(note.updatedAt)}</span>
                    <a href="notes.html">Open →</a>
                </div>
            </article>
        `).join("") || '<p class="muted">No notes yet. Create your first note!</p>';
    }

    if (element("dashboardTasks")) {
        const tasks = appData.tasks.filter(task => !task.completed).slice(0, 5);

        element("dashboardTasks").innerHTML = tasks.map(task => `
            <div class="task-item">
                <span class="task-title">${escapeHTML(task.title)}</span>
                <span class="task-priority">${escapeHTML(task.priority)}</span>
            </div>
        `).join("") || '<p class="muted">No pending tasks.</p>';
    }
}

// ===================================
// CALENDAR
// ===================================

function renderCalendar() {
    const grid = element("calendarGrid");
    if (!grid) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    element("calendarMonth").textContent =
        calendarDate.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric"
        });

    const firstDay = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();

    const today = new Date();

    let html = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        .map(day => `<div class="calendar-day"><b>${day}</b></div>`)
        .join("");

    for (let i = 0; i < firstDay; i++) {
        html += '<div class="calendar-day"></div>';
    }

    for (let day = 1; day <= days; day++) {
        const hasNote = appData.notes.some(note => {
            const date = new Date(note.createdAt);
            return !note.trashed &&
                date.getFullYear() === year &&
                date.getMonth() === month &&
                date.getDate() === day;
        });

        const isToday =
            today.getFullYear() === year &&
            today.getMonth() === month &&
            today.getDate() === day;

        html += `
            <div class="calendar-day ${hasNote ? "has-note" : ""} ${isToday ? "today" : ""}">
                ${day}
            </div>
        `;
    }

    grid.innerHTML = html;
}

element("prevMonth")?.addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    renderCalendar();
});

element("nextMonth")?.addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    renderCalendar();
});

// ===================================
// INITIALIZE APPLICATION
// ===================================

const initialQuery = new URLSearchParams(window.location.search).get("q");

if (initialQuery && element("noteSearch")) {
    element("noteSearch").value = initialQuery;
}

renderFolders();
renderNotes();
renderTasks();
renderDashboard();
renderCalendar();
