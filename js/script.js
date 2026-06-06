// ============================================================
// StorageService — thin localStorage wrapper with safe JSON
// ============================================================
const StorageService = {
  load(key, fallback = []) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return fallback;
      return parsed;
    } catch {
      return fallback;
    }
  },

  save(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // Storage full or blocked — fail silently
    }
  },

  loadValue(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  saveValue(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // fail silently
    }
  },
};

// Storage keys
const TASKS_KEY        = "dashboard_tasks";
const LINKS_KEY        = "dashboard_links";
const THEME_KEY        = "dashboard_theme";
const NAME_KEY         = "dashboard_name";
const TIMER_MINS_KEY   = "dashboard_timer_mins";
const SORT_KEY         = "dashboard_sort";

// ============================================================
// Challenge 1 — ThemeWidget: light / dark mode toggle
// ============================================================
const ThemeWidget = {
  _btn: null,

  init() {
    this._btn = document.getElementById("theme-toggle-btn");
    if (!this._btn) return;

    // Restore saved theme (default: dark)
    const saved = StorageService.loadValue(THEME_KEY, "dark");
    this._apply(saved);

    this._btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      this._apply(current === "dark" ? "light" : "dark");
    });
  },

  _apply(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    StorageService.saveValue(THEME_KEY, theme);

    if (this._btn) {
      if (theme === "light") {
        this._btn.textContent = "🌞";
        this._btn.setAttribute("aria-label", "Switch to dark mode");
      } else {
        this._btn.textContent = "🌙";
        this._btn.setAttribute("aria-label", "Switch to light mode");
      }
    }
  },
};

// ============================================================
// GreetingWidget — live clock, date, time-based greeting,
//                  and Challenge 2: custom name
// ============================================================
const GreetingWidget = {
  _greetingEl: null,
  _timeEl: null,
  _dateEl: null,
  _nameInput: null,
  _intervalId: null,
  _name: "",

  getGreeting(hour) {
    if (hour >= 5 && hour <= 11) return "Good Morning";
    if (hour >= 12 && hour <= 17) return "Good Afternoon";
    if (hour >= 18 && hour <= 21) return "Good Evening";
    return "Good Night";
  },

  formatTime(date) {
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    const ss = String(date.getSeconds()).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  },

  formatDate(date) {
    const weekdays = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    const months   = ["January","February","March","April","May","June",
                      "July","August","September","October","November","December"];
    return `${weekdays[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  },

  init() {
    this._greetingEl = document.getElementById("greeting-text");
    this._timeEl     = document.getElementById("greeting-time");
    this._dateEl     = document.getElementById("greeting-date");
    this._nameInput  = document.getElementById("greeting-name-input");

    if (!this._greetingEl) return;

    // Restore saved name
    this._name = StorageService.loadValue(NAME_KEY, "") || "";
    if (this._nameInput) {
      this._nameInput.value = this._name;

      // Update greeting immediately when user types, save on input
      this._nameInput.addEventListener("input", () => {
        this._name = this._nameInput.value.trim();
        StorageService.saveValue(NAME_KEY, this._name);
        this.tick();
      });
    }

    this.tick();
    this._intervalId = setInterval(() => this.tick(), 1000);
  },

  tick() {
    const now = new Date();
    const base = this.getGreeting(now.getHours());

    if (this._greetingEl) {
      // Challenge 2: append name if provided
      this._greetingEl.textContent = this._name ? `${base}, ${this._name}` : base;
    }
    if (this._timeEl) this._timeEl.textContent = this.formatTime(now);
    if (this._dateEl) this._dateEl.textContent = this.formatDate(now);
  },
};

// ============================================================
// TimerWidget — Pomodoro countdown + Challenge 3: custom duration
// ============================================================
const TimerWidget = {
  state: "idle",
  remaining: 1500,      // seconds
  durationMins: 25,     // current configured duration
  intervalId: null,
  _resetPatched: false,

  start() {
    if (this.state === "running") return;
    this.state = "running";
    this.intervalId = setInterval(() => this.tick(), 1000);
    this.render();
  },

  pause() {
    if (this.state !== "running") return;
    this.state = "paused";
    clearInterval(this.intervalId);
    this.intervalId = null;
    this.render();
  },

  reset() {
    clearInterval(this.intervalId);
    this.intervalId = null;
    this.state = "idle";
    this.remaining = this.durationMins * 60;
    this.render();
  },

  tick() {
    this.remaining -= 1;
    if (this.remaining <= 0) {
      this.remaining = 0;
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.state = "idle";
      this.render();
      this.alert();
      return;
    }
    this.render();
  },

  render() {
    const mins = String(Math.floor(this.remaining / 60)).padStart(2, "0");
    const secs = String(this.remaining % 60).padStart(2, "0");

    if (this._displayEl) this._displayEl.textContent = `${mins}:${secs}`;

    if (this._startBtn) {
      this._startBtn.textContent =
        this.state === "running" ? "Pause" :
        this.state === "paused"  ? "Resume" : "Start";
    }

    if (this._stopBtn) this._stopBtn.disabled = this.state !== "running";

    // Keep the duration input in sync with current configured value
    if (this._durationInput) this._durationInput.value = this.durationMins;
  },

  /**
   * Challenge 3: apply a new duration (in minutes) and reset the timer.
   * Only allowed when timer is idle.
   */
  setDuration(mins) {
    const parsed = parseInt(mins, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 120) return;
    this.durationMins = parsed;
    StorageService.saveValue(TIMER_MINS_KEY, parsed);
    // Reset to the new duration
    this.reset();
  },

  alert() {
    const showFallback = () => {
      if (!this._alertEl) return;
      if (!this._alertEl.querySelector(".timer-alert-msg")) {
        const msg = document.createElement("span");
        msg.className = "timer-alert-msg";
        msg.textContent = "⏰ Focus session complete!";

        const dismissBtn = document.createElement("button");
        dismissBtn.type = "button";
        dismissBtn.className = "timer-alert-dismiss";
        dismissBtn.textContent = "✕";
        dismissBtn.setAttribute("aria-label", "Dismiss alert");
        dismissBtn.addEventListener("click", () => {
          this._alertEl.hidden = true;
          this._alertEl.innerHTML = "";
        });

        this._alertEl.appendChild(msg);
        this._alertEl.appendChild(dismissBtn);
      }
      this._alertEl.hidden = false;
    };

    // Patch reset once to also clear the alert banner
    if (!this._resetPatched) {
      const originalReset = this.reset.bind(this);
      this.reset = () => {
        if (this._alertEl) {
          this._alertEl.hidden = true;
          this._alertEl.innerHTML = "";
        }
        originalReset();
      };
      this._resetPatched = true;
    }

    try {
      const AudioContextClass =
        window.AudioContext ||
        /** @type {any} */ (window).webkitAudioContext;

      if (!AudioContextClass) { showFallback(); return; }

      const ctx = new AudioContextClass();

      const playBeep = () => {
        const oscillator = ctx.createOscillator();
        const gainNode   = ctx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(880, ctx.currentTime);
        gainNode.gain.setValueAtTime(0, ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.05);
        gainNode.gain.setValueAtTime(0.5, ctx.currentTime + 0.9);
        gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.0);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 1.05);
        oscillator.onended = () => ctx.close();
      };

      if (ctx.state === "suspended") {
        ctx.resume().then(playBeep).catch(showFallback);
      } else {
        playBeep();
      }
    } catch {
      showFallback();
    }
  },

  init() {
    const widget = document.getElementById("timer-widget");
    if (!widget) return;

    this._displayEl    = document.getElementById("timer-display");
    this._alertEl      = document.getElementById("timer-alert");
    this._startBtn     = document.getElementById("timer-start-btn");
    this._stopBtn      = document.getElementById("timer-stop-btn");
    this._resetBtn     = document.getElementById("timer-reset-btn");
    this._durationInput = document.getElementById("timer-duration-input");
    this._setBtn       = document.getElementById("timer-set-btn");

    // Restore saved duration
    const savedMins = StorageService.loadValue(TIMER_MINS_KEY, 25);
    if (Number.isFinite(savedMins) && savedMins >= 1 && savedMins <= 120) {
      this.durationMins = savedMins;
    }
    this.remaining = this.durationMins * 60;

    this._startBtn?.addEventListener("click", () => {
      if (this.state === "running") this.pause(); else this.start();
    });

    this._stopBtn?.addEventListener("click", () => this.pause());
    this._resetBtn?.addEventListener("click", () => this.reset());

    // Challenge 3: Set button applies the custom duration
    this._setBtn?.addEventListener("click", () => {
      if (this.state !== "idle") return; // don't change while running
      this.setDuration(this._durationInput?.value ?? "25");
    });

    // Also allow pressing Enter in the duration input
    this._durationInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && this.state === "idle") {
        this.setDuration(this._durationInput.value);
      }
    });

    this.render();
  },
};

// ============================================================
// TodoWidget — full CRUD + Challenge 4: duplicate prevention
//                           + Challenge 5: sort tasks
// ============================================================
const TodoWidget = {
  /** @type {Array<{id: string, description: string, completed: boolean}>} */
  tasks: [],

  /**
   * Current sort mode: "none" | "alpha" | "status"
   * @type {"none"|"alpha"|"status"}
   */
  sortMode: "none",

  init() {
    this._inputEl  = document.getElementById("task-input");
    this._addBtn   = document.getElementById("add-task-btn");
    this._listEl   = document.getElementById("task-list");
    this._errorEl  = document.getElementById("task-error");

    // Sort buttons (Challenge 5)
    this._sortAlphaBtn  = document.getElementById("sort-alpha-btn");
    this._sortStatusBtn = document.getElementById("sort-status-btn");
    this._sortNoneBtn   = document.getElementById("sort-none-btn");

    if (!this._listEl) return;

    // Load tasks and sort preference from storage
    this.tasks    = StorageService.load(TASKS_KEY);
    this.sortMode = StorageService.loadValue(SORT_KEY, "none") || "none";

    // Bind Add button
    this._addBtn?.addEventListener("click", () => {
      this.addTask(this._inputEl?.value ?? "");
    });

    this._inputEl?.addEventListener("keydown", (e) => {
      this.clearError();
      if (e.key === "Enter") this.addTask(this._inputEl.value ?? "");
    });

    // Challenge 5: sort button listeners
    this._sortAlphaBtn?.addEventListener("click", () => this._setSort("alpha"));
    this._sortStatusBtn?.addEventListener("click", () => this._setSort("status"));
    this._sortNoneBtn?.addEventListener("click", () => this._setSort("none"));

    this._updateSortButtons();
    this.renderList();
  },

  // ── Challenge 5 helpers ──────────────────────────────────

  _setSort(mode) {
    this.sortMode = mode;
    StorageService.saveValue(SORT_KEY, mode);
    this._updateSortButtons();
    this.renderList();
  },

  _updateSortButtons() {
    const modes = { alpha: this._sortAlphaBtn, status: this._sortStatusBtn, none: this._sortNoneBtn };
    for (const [mode, btn] of Object.entries(modes)) {
      btn?.setAttribute("aria-pressed", mode === this.sortMode ? "true" : "false");
    }
  },

  /**
   * Return a sorted copy of this.tasks according to the current sortMode.
   * Does NOT mutate the original array so insertion order is preserved for "none".
   */
  _getSortedTasks() {
    const copy = [...this.tasks];
    if (this.sortMode === "alpha") {
      copy.sort((a, b) =>
        a.description.localeCompare(b.description, undefined, { sensitivity: "base" })
      );
    } else if (this.sortMode === "status") {
      // Incomplete tasks first, completed tasks last
      copy.sort((a, b) => Number(a.completed) - Number(b.completed));
    }
    return copy;
  },

  // ── Challenge 4: duplicate prevention ────────────────────

  /**
   * Check whether a description (case-insensitive, trimmed) already exists.
   * @param {string} trimmed
   * @param {string|null} [excludeId] — id to exclude (for edit validation)
   * @returns {boolean}
   */
  _isDuplicate(trimmed, excludeId = null) {
    const lower = trimmed.toLowerCase();
    return this.tasks.some(
      (t) => t.description.toLowerCase() === lower && t.id !== excludeId
    );
  },

  // ── Core CRUD ─────────────────────────────────────────────

  addTask(description) {
    const trimmed = description.trim();

    if (trimmed.length === 0) {
      this.renderError("Task description cannot be empty.");
      return;
    }

    if (trimmed.length > 200) {
      this.renderError("Task description must be 200 characters or fewer.");
      return;
    }

    // Challenge 4: prevent duplicates
    if (this._isDuplicate(trimmed)) {
      this.renderError(`"${trimmed}" already exists in your list.`);
      return;
    }

    const task = {
      id: (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
        ? crypto.randomUUID()
        : Date.now().toString(),
      description: trimmed,
      completed: false,
    };

    this.tasks.push(task);
    this.save();
    this.renderList();

    if (this._inputEl) this._inputEl.value = "";
    this.clearError();
  },

  toggleComplete(id) {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    this.save();
    this.renderList();
  },

  deleteTask(id) {
    const index = this.tasks.findIndex((t) => t.id === id);
    if (index === -1) return;
    this.tasks.splice(index, 1);
    this.save();
    this.renderList();
  },

  save() {
    StorageService.save(TASKS_KEY, this.tasks);
  },

  beginEdit(id) {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) return;

    const li = this._listEl?.querySelector(`[data-id="${id}"]`);
    if (!li) return;

    li.querySelectorAll(".task-display").forEach((el) => { el.hidden = true; });

    let editRow = li.querySelector(".task-edit-row");
    if (!editRow) {
      editRow = document.createElement("div");
      editRow.className = "task-edit-row";

      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "task-edit-input";
      editInput.maxLength = 200;
      editInput.setAttribute("aria-label", "Edit task description");

      const editError = document.createElement("span");
      editError.className = "task-edit-error";
      editError.setAttribute("role", "alert");
      editError.setAttribute("aria-live", "polite");

      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "task-confirm-btn";
      confirmBtn.textContent = "Save";
      confirmBtn.setAttribute("aria-label", "Save edit");

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "task-cancel-btn";
      cancelBtn.textContent = "Cancel";
      cancelBtn.setAttribute("aria-label", "Cancel edit");

      editInput.addEventListener("input", () => { editError.textContent = ""; });

      confirmBtn.addEventListener("click", () => { this.confirmEdit(id, editInput.value); });

      editInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter")  this.confirmEdit(id, editInput.value);
        if (e.key === "Escape") this.cancelEdit(id);
      });

      cancelBtn.addEventListener("click", () => { this.cancelEdit(id); });

      editRow.appendChild(editInput);
      editRow.appendChild(editError);
      editRow.appendChild(confirmBtn);
      editRow.appendChild(cancelBtn);
      li.appendChild(editRow);
    } else {
      editRow.hidden = false;
    }

    const editInput = editRow.querySelector(".task-edit-input");
    if (editInput) {
      editInput.value = task.description;
      editInput.focus();
      editInput.select();
    }

    const editError = editRow.querySelector(".task-edit-error");
    if (editError) editError.textContent = "";
  },

  confirmEdit(id, newText) {
    const trimmed = (newText || "").trim();

    const li = this._listEl?.querySelector(`[data-id="${id}"]`);
    const editError = li?.querySelector(".task-edit-error");

    if (trimmed.length === 0) {
      if (editError) editError.textContent = "Task description cannot be empty.";
      return;
    }

    // Challenge 4: prevent duplicate on edit (excluding the task itself)
    if (this._isDuplicate(trimmed, id)) {
      if (editError) editError.textContent = `"${trimmed}" already exists in your list.`;
      return;
    }

    const task = this.tasks.find((t) => t.id === id);
    if (!task) return;

    task.description = trimmed;
    this.save();
    this.renderList();
  },

  cancelEdit() {
    this.renderList();
  },

  renderList() {
    if (!this._listEl) return;
    this._listEl.innerHTML = "";

    const sorted = this._getSortedTasks();

    sorted.forEach((task) => {
      const li = document.createElement("li");
      li.className = "task-item" + (task.completed ? " task-completed" : "");
      li.dataset.id = task.id;

      const displayRow = document.createElement("div");
      displayRow.className = "task-display";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = task.completed;
      checkbox.id = `task-check-${task.id}`;
      checkbox.setAttribute(
        "aria-label",
        `Mark "${task.description}" as ${task.completed ? "incomplete" : "complete"}`
      );
      checkbox.addEventListener("change", () => { this.toggleComplete(task.id); });

      const label = document.createElement("label");
      label.htmlFor = `task-check-${task.id}`;
      label.className = "task-description";
      label.textContent = task.description;

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "task-edit-btn";
      editBtn.textContent = "Edit";
      editBtn.setAttribute("aria-label", `Edit task "${task.description}"`);
      editBtn.addEventListener("click", () => { this.beginEdit(task.id); });

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "task-delete-btn";
      deleteBtn.textContent = "Delete";
      deleteBtn.setAttribute("aria-label", `Delete task "${task.description}"`);
      deleteBtn.addEventListener("click", () => { this.deleteTask(task.id); });

      displayRow.appendChild(checkbox);
      displayRow.appendChild(label);
      displayRow.appendChild(editBtn);
      displayRow.appendChild(deleteBtn);
      li.appendChild(displayRow);
      this._listEl.appendChild(li);
    });
  },

  renderError(message) {
    if (this._errorEl) this._errorEl.textContent = message;
  },

  clearError() {
    if (this._errorEl) this._errorEl.textContent = "";
  },
};

// ============================================================
// QuickLinksWidget — unchanged core, light-theme compatible
// ============================================================
const QuickLinksWidget = {
  links: [],
  MAX_LINKS: 20,

  _containerEl: null,
  _labelInputEl: null,
  _urlInputEl: null,
  _addBtnEl: null,
  _limitMsgEl: null,
  _labelErrorEl: null,
  _urlErrorEl: null,

  init() {
    const widget = document.getElementById("quicklinks-widget");
    if (!widget) return;

    this._containerEl  = document.getElementById("links-container");
    this._labelInputEl = document.getElementById("link-label-input");
    this._urlInputEl   = document.getElementById("link-url-input");
    this._addBtnEl     = document.getElementById("add-link-btn");
    this._limitMsgEl   = document.getElementById("links-limit-msg");
    this._labelErrorEl = document.getElementById("link-label-error");
    this._urlErrorEl   = document.getElementById("link-url-error");

    this.links = StorageService.load(LINKS_KEY);

    this._labelInputEl?.addEventListener("input", () => {
      if (this._labelErrorEl) this._labelErrorEl.textContent = "";
    });
    this._urlInputEl?.addEventListener("input", () => {
      if (this._urlErrorEl) this._urlErrorEl.textContent = "";
    });

    this._addBtnEl?.addEventListener("click", () => {
      this.addLink(this._labelInputEl?.value ?? "", this._urlInputEl?.value ?? "");
    });

    const handleEnter = (e) => {
      if (e.key === "Enter") {
        this.addLink(this._labelInputEl?.value ?? "", this._urlInputEl?.value ?? "");
      }
    };
    this._labelInputEl?.addEventListener("keydown", handleEnter);
    this._urlInputEl?.addEventListener("keydown", handleEnter);

    this.renderLinks();
  },

  addLink(label, url) {
    if (this.links.length >= this.MAX_LINKS) return;

    const trimmedLabel = label.trim();
    const trimmedUrl   = url.trim();
    let labelErr = "";
    let urlErr   = "";

    if (trimmedLabel.length === 0)       labelErr = "Label cannot be empty.";
    else if (trimmedLabel.length > 50)   labelErr = "Label must be 50 characters or fewer.";

    if (trimmedUrl.length === 0)         urlErr = "URL cannot be empty.";
    else if (!trimmedUrl.startsWith("http://") && !trimmedUrl.startsWith("https://"))
                                         urlErr = 'URL must start with "http://" or "https://".';
    else if (trimmedUrl.length > 2048)   urlErr = "URL must be 2048 characters or fewer.";

    if (labelErr || urlErr) { this.renderErrors(labelErr, urlErr); return; }

    this.renderErrors("", "");

    const link = {
      id: (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
        ? crypto.randomUUID()
        : Date.now().toString(),
      label: trimmedLabel,
      url:   trimmedUrl,
    };

    this.links.push(link);
    this.save();
    this.renderLinks();

    if (this._labelInputEl) this._labelInputEl.value = "";
    if (this._urlInputEl)   this._urlInputEl.value   = "";
  },

  deleteLink(id) {
    const index = this.links.findIndex((l) => l.id === id);
    if (index === -1) return;
    this.links.splice(index, 1);
    this.save();
    this.renderLinks();
  },

  openLink(url) {
    window.open(url, "_blank");
  },

  save() {
    StorageService.save(LINKS_KEY, this.links);
  },

  renderLinks() {
    if (!this._containerEl) return;
    this._containerEl.innerHTML = "";

    this.links.forEach((link) => {
      const item = document.createElement("div");
      item.className = "link-item";
      item.dataset.id = link.id;

      const linkBtn = document.createElement("button");
      linkBtn.type = "button";
      linkBtn.className = "link-open-btn";
      linkBtn.textContent = link.label;
      linkBtn.setAttribute("aria-label", `Open ${link.label} (${link.url})`);
      linkBtn.setAttribute("title", link.url);
      linkBtn.addEventListener("click", () => this.openLink(link.url));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "link-delete-btn";
      deleteBtn.textContent = "✕";
      deleteBtn.setAttribute("aria-label", `Delete link "${link.label}"`);
      deleteBtn.addEventListener("click", () => this.deleteLink(link.id));

      item.appendChild(linkBtn);
      item.appendChild(deleteBtn);
      this._containerEl.appendChild(item);
    });

    const atLimit = this.links.length >= this.MAX_LINKS;
    if (this._addBtnEl)     this._addBtnEl.disabled     = atLimit;
    if (this._labelInputEl) this._labelInputEl.disabled = atLimit;
    if (this._urlInputEl)   this._urlInputEl.disabled   = atLimit;
    if (this._limitMsgEl)   this._limitMsgEl.textContent =
      atLimit ? `Maximum of ${this.MAX_LINKS} links reached.` : "";
  },

  renderErrors(labelErr, urlErr) {
    if (this._labelErrorEl) this._labelErrorEl.textContent = labelErr;
    if (this._urlErrorEl)   this._urlErrorEl.textContent   = urlErr;
  },
};

// ============================================================
// Bootstrap — initialise all widgets after DOM is ready
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  ThemeWidget.init();
  GreetingWidget.init();
  TimerWidget.init();
  TodoWidget.init();
  QuickLinksWidget.init();
});
