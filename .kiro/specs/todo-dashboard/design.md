# Design Document: Todo Dashboard

## Overview

The Todo Dashboard is a single-page, client-side web application built with plain HTML, CSS, and vanilla JavaScript — no build tools, no frameworks, no dependencies. It lives entirely in three files: `index.html`, `css/style.css`, and `js/script.js`.

The dashboard aggregates four productivity widgets on one page:

1. **Greeting Widget** — live clock (HH:MM:SS), date, and time-based greeting
2. **Focus Timer** — 25-minute Pomodoro-style countdown
3. **To-Do List** — full CRUD task manager persisted to Local Storage
4. **Quick Links** — user-defined URL shortcut buttons persisted to Local Storage

All persistent state is stored in the browser's `localStorage` under two well-known keys. No network requests are made. The app must work correctly after a hard refresh.

---

## Architecture

The application follows a simple **widget-per-module** pattern within a single JavaScript file. Each widget is an immediately-invoked or explicitly-called initialisation function that owns its own state and DOM references. A thin shared layer handles Local Storage reads/writes.

```
index.html
 └── <body>
      ├── #greeting-widget
      ├── #timer-widget
      ├── #todo-widget
      └── #quicklinks-widget

css/style.css          — all visual rules, responsive breakpoints

js/script.js
 ├── StorageService     — read/write/parse localStorage
 ├── GreetingWidget     — clock, date, greeting string
 ├── TimerWidget        — countdown logic, audio alert
 ├── TodoWidget         — add/edit/complete/delete tasks
 └── QuickLinksWidget   — add/delete links, open in new tab
```

### Initialisation Flow

```
DOMContentLoaded
  ├── GreetingWidget.init()   → setInterval(tick, 1000)
  ├── TimerWidget.init()      → bind controls
  ├── TodoWidget.init()       → load from storage, render list
  └── QuickLinksWidget.init() → load from storage, render buttons
```

Each widget is self-contained. Widgets do not call each other directly. The only shared dependency is `StorageService`.

---

## Components and Interfaces

### StorageService

Thin wrapper around `localStorage` with safe JSON parsing.

```js
StorageService = {
  load(key, fallback = [])  → Array    // JSON.parse with try/catch; returns fallback on any error
  save(key, data)           → void     // JSON.stringify and localStorage.setItem
}
```

Keys used:
- `"dashboard_tasks"` — array of Task objects
- `"dashboard_links"` — array of Link objects

### GreetingWidget

Owns a single `setInterval` that fires every 1 000 ms. On each tick it reads `new Date()` and updates three DOM elements.

```js
GreetingWidget = {
  init()            → void   // grab DOM refs, start interval
  tick()            → void   // update time, date, greeting
  getGreeting(hour) → string // pure function: hour (0-23) → greeting string
  formatTime(date)  → string // pure function: Date → "HH:MM:SS"
  formatDate(date)  → string // pure function: Date → "Weekday, D Month YYYY"
}
```

### TimerWidget

Manages a countdown interval and three possible states: `"idle"`, `"running"`, `"paused"`.

```js
TimerWidget = {
  state: "idle" | "running" | "paused"
  remaining: number   // seconds remaining (starts at 1500)
  intervalId: number | null

  init()    → void
  start()   → void   // idle/paused → running
  pause()   → void   // running → paused
  reset()   → void   // any → idle, remaining = 1500
  tick()    → void   // decrement remaining; stop + alert at 0
  render()  → void   // update display and button labels/states
  alert()   → void   // play AudioContext beep; fallback banner if unavailable
}
```

Button label logic driven by state:
- `"idle"` → Start button: "Start", Stop disabled
- `"running"` → Start button: "Pause", Stop enabled
- `"paused"` → Start button: "Resume", Stop disabled

### TodoWidget

Manages an in-memory `tasks[]` array that is always a mirror of `localStorage`.

```js
TodoWidget = {
  tasks: Task[]

  init()                      → void
  addTask(description)        → void   // validates, creates Task, saves, renders
  toggleComplete(id)          → void
  beginEdit(id)               → void   // swap display for inline input
  confirmEdit(id, newText)    → void   // validates, updates, saves, renders
  cancelEdit(id)              → void   // restore display mode
  deleteTask(id)              → void   // remove, save, render
  renderList()                → void   // full re-render of #task-list
  renderError(message)        → void   // show inline error below input
  clearError()                → void
  save()                      → void   // StorageService.save(TASKS_KEY, tasks)
}
```

### QuickLinksWidget

Manages an in-memory `links[]` array.

```js
QuickLinksWidget = {
  links: Link[]
  MAX_LINKS: 20

  init()                    → void
  addLink(label, url)       → void   // validates label & URL, adds, saves, renders
  deleteLink(id)            → void
  openLink(url)             → void   // window.open(url, "_blank")
  renderLinks()             → void
  renderErrors(labelErr, urlErr) → void
  save()                    → void
}
```

---

## Data Models

### Task

```js
{
  id:          string,   // crypto.randomUUID() or Date.now().toString()
  description: string,   // 1–200 characters
  completed:   boolean
}
```

### Link

```js
{
  id:    string,   // crypto.randomUUID() or Date.now().toString()
  label: string,   // 1–50 characters
  url:   string    // must start with "http://" or "https://"
}
```

### Local Storage Schema

| Key | Value |
|-----|-------|
| `dashboard_tasks` | JSON array of `Task` objects |
| `dashboard_links` | JSON array of `Link` objects |

### Validation Rules

| Field | Rule |
|-------|------|
| Task description (add) | Non-empty after trim; ≤ 200 chars |
| Task description (edit) | Non-empty after trim |
| Link label | Non-empty after trim; ≤ 50 chars |
| Link URL | Non-empty; starts with `http://` or `https://`; ≤ 2048 chars |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting function covers all hours

*For any* integer hour in the range 0–23, `getGreeting(hour)` SHALL return exactly one of the four strings: "Good Morning", "Good Afternoon", "Good Evening", or "Good Night", and never return an empty string or throw.

**Validates: Requirements 1.4, 1.5, 1.6, 1.7**

---

### Property 2: Greeting period boundaries are correct

*For any* hour value, the greeting returned SHALL match the period it belongs to: Morning [5–11], Afternoon [12–17], Evening [18–21], Night [22–23, 0–4]. No hour shall map to two different greetings.

**Validates: Requirements 1.4, 1.5, 1.6, 1.7, 1.8**

---

### Property 3: Time format is always valid HH:MM:SS

*For any* `Date` object, `formatTime(date)` SHALL return a string matching the regex `/^\d{2}:\d{2}:\d{2}$/`.

**Validates: Requirements 1.2**

---

### Property 4: Date format is always well-formed

*For any* `Date` object, `formatDate(date)` SHALL return a non-empty string that contains the weekday name, a numeric day, a month name, and a 4-digit year.

**Validates: Requirements 1.3**

---

### Property 5: Task addition round-trip

*For any* valid task description (non-empty, ≤ 200 chars), after calling `addTask(description)` the task SHALL be retrievable from `localStorage` under `dashboard_tasks` with the same description and `completed: false`.

**Validates: Requirements 3.2, 3.12, 5.1**

---

### Property 6: Whitespace-only and empty task descriptions are rejected

*For any* string composed entirely of whitespace characters (including the empty string), `addTask` SHALL reject it — the task list length SHALL remain unchanged and an error message SHALL be displayed.

**Validates: Requirements 3.3**

---

### Property 7: Over-length task descriptions are rejected

*For any* string whose trimmed length exceeds 200 characters, `addTask` SHALL reject it — the task list length SHALL remain unchanged and an error message SHALL be displayed.

**Validates: Requirements 3.5**

---

### Property 8: Toggle completion is an involution

*For any* task in the list, calling `toggleComplete(id)` twice SHALL leave the task's `completed` state identical to its state before the first toggle.

**Validates: Requirements 3.6**

---

### Property 9: Edit round-trip preserves identity

*For any* task with a valid updated description, after `confirmEdit(id, newText)` the task stored in `localStorage` SHALL have `description === newText` and all other fields unchanged.

**Validates: Requirements 3.8, 3.12, 5.1**

---

### Property 10: Storage serialisation round-trip

*For any* array of Task objects, `StorageService.save(key, tasks)` followed by `StorageService.load(key)` SHALL return a deeply-equal array.

**Validates: Requirements 5.1, 5.2, 5.3**

---

### Property 11: Corrupt / absent storage initialises to empty array

*For any* `localStorage` state where the value under a key is absent, non-JSON, or not a JSON array, `StorageService.load(key)` SHALL return `[]` and SHALL NOT throw.

**Validates: Requirements 5.4, 4.10**

---

### Property 12: Quick Link URL validation

*For any* string, the URL validator SHALL accept it if and only if it starts with `"http://"` or `"https://"` and is non-empty. All other strings SHALL be rejected.

**Validates: Requirements 4.2, 4.4**

---

### Property 13: Quick Links cap enforced

*For any* state where 20 links are already stored, calling `addLink` with a valid label and URL SHALL leave the links list unchanged (still 20 items) and the Add Link control SHALL remain disabled.

**Validates: Requirements 4.9**

---

## Error Handling

### Local Storage Errors

`StorageService.load` wraps `JSON.parse` and `localStorage.getItem` in a try/catch. Any error — including `SecurityError` (storage blocked by the browser), malformed JSON, or a non-array value — returns the `fallback` (default `[]`). The component renders an empty initial state with no visible error.

`StorageService.save` wraps `localStorage.setItem` in a try/catch. If storage is full (`QuotaExceededError`) or blocked, the error is silently caught. A future enhancement could surface a toast, but the requirement does not mandate it.

### Audio Playback Errors

`TimerWidget.alert()` creates a short beep via the Web Audio API (`AudioContext`). If `AudioContext` is unavailable or the `resume()` promise rejects, the catch block sets a visible banner in the timer widget that persists until the user clicks Reset or dismisses it. This satisfies Requirement 2.8.

### Validation Errors

Inline error messages are rendered below the relevant input. They are cleared as soon as the user starts typing in the associated field (Requirement 3.4). Edit-mode validation errors are shown inline next to the edit input.

### Timer Edge Cases

- The countdown interval clears itself when `remaining` reaches 0, preventing underflow.
- Rapid clicking of Start/Pause cannot create duplicate intervals because `start()` checks `state !== "running"` before calling `setInterval`.

---

## Testing Strategy

### Unit Tests (example-based)

Write focused unit tests for the pure functions and core logic modules. Suggested framework: **no framework required** — tests can be vanilla JS assertions run in the browser console or a lightweight runner like `qunit` loaded via CDN if desired.

Key example tests:

- `getGreeting(0)` → `"Good Night"`, `getGreeting(11)` → `"Good Morning"`, `getGreeting(17)` → `"Good Afternoon"`, `getGreeting(21)` → `"Good Evening"`
- `formatTime` with midnight (`00:00:00`), noon (`12:00:00`), end of day (`23:59:59`)
- `addTask("")` rejects; `addTask("  ")` rejects; `addTask("x".repeat(201))` rejects
- `deleteTask` removes exactly one item; task list length decreases by 1
- `QuickLinksWidget.addLink` with 20 existing links is a no-op
- URL validator: accepts `"https://example.com"`, rejects `"ftp://x"`, `""`, `"example.com"`
- `StorageService.load` with `null`, `"not-json"`, `"123"`, `"[]"`, `"[{\"id\":\"1\"}]"`

### Property-Based Tests

Use **[fast-check](https://github.com/dubzzz/fast-check)** loaded via CDN (no npm required — `<script src="https://cdn.jsdelivr.net/npm/fast-check/lib/bundle/fast-check.min.js"></script>` in a test HTML file).

Each property-based test runs a minimum of **100 iterations**.

Tag format for each test: `// Feature: todo-dashboard, Property N: <property_text>`

| Property | Test description | Generator |
|----------|-----------------|-----------|
| P1 & P2 | `getGreeting` covers all hours with correct mapping | `fc.integer({min:0, max:23})` |
| P3 | `formatTime` always returns `HH:MM:SS` pattern | `fc.date()` |
| P4 | `formatDate` always returns well-formed string | `fc.date()` |
| P5 | Task add round-trip via StorageService | `fc.string({minLength:1,maxLength:200}).filter(s=>s.trim().length>0)` |
| P6 | Whitespace descriptions rejected | `fc.stringOf(fc.constantFrom(' ','\t','\n'))` |
| P7 | Over-length descriptions rejected | `fc.string({minLength:201})` |
| P8 | Toggle completion is involution | random task + two toggles |
| P9 | Edit round-trip preserves identity | valid task + valid new description |
| P10 | Storage serialisation round-trip | `fc.array(fc.record({id:fc.string(),description:fc.string(),completed:fc.boolean()}))` |
| P11 | Corrupt storage returns `[]` | `fc.oneof(fc.constant(null), fc.string(), fc.integer())` |
| P12 | URL validator accepts iff starts with http(s) | `fc.string()` split into valid/invalid |
| P13 | Links cap enforced at 20 | seed 20 links, attempt one more |

**Note:** P1 and P2 test the same function (`getGreeting`) from different angles — P2 subsumes P1's "no empty string" guarantee when combined with the bijective mapping check. They can be implemented as a single property test that asserts both the non-null return and the correct period assignment.

### Integration / Smoke Tests

- Load `index.html` in a browser, open DevTools → Application → Local Storage. Add a task, refresh — verify it persists.
- Set `localStorage.setItem("dashboard_tasks", "!!!invalid")`, reload — verify no error thrown and list is empty.
- Set system clock near a greeting boundary (e.g., 11:59:58), watch greeting update within one second of midnight.
- Disable audio in browser settings, let timer reach 00:00 — verify fallback banner appears.

### Accessibility Smoke Checks

- Tab through all interactive elements; verify visible focus ring present on each.
- Run browser accessibility audit (Lighthouse or axe DevTools) and resolve any contrast failures (target WCAG AA ≥ 4.5:1).
