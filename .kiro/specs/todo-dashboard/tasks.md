# Implementation Plan: Todo Dashboard

## Overview

Build the Todo Dashboard as a single-page, client-side app across three files (`index.html`, `css/style.css`, `js/script.js`). Implementation proceeds widget by widget — shared infrastructure first, then each widget, finishing with layout, responsiveness, and accessibility. A test HTML file (`tests/pbt.html`) hosts all property-based tests via fast-check loaded from CDN.

---

## Tasks

- [x] 1. Scaffold HTML structure and shared test file
  - Replace the existing `index.html` body with the four widget sections: `#greeting-widget`, `#timer-widget`, `#todo-widget`, `#quicklinks-widget`
  - Add semantic landmarks (`<header>`, `<main>`, `<section>`) and ARIA labels for each widget
  - Include `<link rel="stylesheet" href="css/style.css">` and `<script src="js/script.js" defer></script>`
  - _Requirements: 6.1, 6.5, 6.7_

- [x] 2. Implement `StorageService` and its property tests
  - [x] 2.1 Implement `StorageService` in `js/script.js`
    - Write `StorageService.load(key, fallback=[])` — JSON.parse wrapped in try/catch, returns fallback on any error
    - Write `StorageService.save(key, data)` — JSON.stringify + localStorage.setItem wrapped in try/catch
    - _Requirements: 5.1, 5.2, 5.4_

- [x] 3. Implement `GreetingWidget` and its property tests
  - [x] 3.1 Implement `GreetingWidget` in `js/script.js`
    - Write `getGreeting(hour)` — pure function mapping hour 0–23 to one of four greeting strings (Morning [5–11], Afternoon [12–17], Evening [18–21], Night [22–23, 0–4])
    - Write `formatTime(date)` — pure function returning `"HH:MM:SS"` with zero-padding
    - Write `formatDate(date)` — pure function returning `"Weekday, D Month YYYY"` (e.g., `"Monday, 2 June 2025"`)
    - Write `GreetingWidget.init()` — grab DOM refs from `#greeting-widget`, start `setInterval(tick, 1000)`
    - Write `GreetingWidget.tick()` — call `new Date()`, update three DOM elements
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8_



 





- [x] 5. Implement `TimerWidget`
  - [x] 5.1 Implement `TimerWidget` state machine and countdown logic in `js/script.js`
    - Write `TimerWidget` object with `state`, `remaining`, `intervalId` fields
    - Write `start()` — transitions `idle`/`paused` → `running`, calls `setInterval(tick, 1000)`, guards against duplicate intervals with `state !== "running"` check
    - Write `pause()` — transitions `running` → `paused`, clears interval
    - Write `reset()` — any state → `idle`, clears interval, sets `remaining = 1500`, calls `render()`
    - Write `tick()` — decrements `remaining`; when it reaches 0, clears interval, calls `render()` then `alert()`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [x] 5.2 Implement `TimerWidget.render()` and `TimerWidget.alert()` in `js/script.js`
    - Write `render()` — formats `remaining` as `MM:SS`, updates display, sets Start button label ("Start"/"Pause"/"Resume"), enables/disables Stop button per state
    - Write `alert()` — play a ≥1 s beep via `AudioContext`; on any failure, show a visible fallback banner inside `#timer-widget` that persists until Reset or user dismissal
    - Write `init()` — grab DOM refs from `#timer-widget`, bind click handlers for Start/Stop/Reset buttons, call `render()`
    - _Requirements: 2.3, 2.7, 2.8, 2.9, 2.10, 2.11_

- [x] 6. Implement `TodoWidget` and its property tests
  - [x] 6.1 Implement `TodoWidget` core CRUD in `js/script.js`
    - Write `TodoWidget` with `tasks[]` array (loaded from `StorageService` on init)
    - Write `addTask(description)` — trim, validate (non-empty, ≤ 200 chars), generate `id` via `crypto.randomUUID()` or `Date.now().toString()`, push Task `{ id, description, completed: false }`, call `save()` then `renderList()`
    - Write `toggleComplete(id)` — flip `completed`, call `save()` then `renderList()`
    - Write `deleteTask(id)` — splice from `tasks`, call `save()` then `renderList()`
    - Write `save()` — `StorageService.save("dashboard_tasks", tasks)`
    - _Requirements: 3.2, 3.5, 3.6, 3.11, 3.12, 5.1_

  - [x] 6.2 Implement `TodoWidget` edit mode and error display in `js/script.js`
    - Write `beginEdit(id)` — swap task row from display mode to an inline input pre-filled with current description
    - Write `confirmEdit(id, newText)` — validate (non-empty after trim), update `tasks[i].description`, call `save()` then `renderList()`; on empty, display inline error
    - Write `cancelEdit(id)` — restore display mode with original description
    - Write `renderError(message)` / `clearError()` — show/clear inline error below the add-task input
    - Wire: clear error on any `keydown` event in the task input field
    - Write `renderList()` — full re-render of `#task-list`; completed tasks get strikethrough + reduced opacity
    - Write `init()` — load from storage, render list, bind Add button click and Enter keypress on input
    - _Requirements: 3.1, 3.3, 3.4, 3.7, 3.8, 3.9, 3.10, 3.13_

  







 



- [x] 8. Implement `QuickLinksWidget` and its property tests
  - [x] 8.1 Implement `QuickLinksWidget` core add/delete/render in `js/script.js`
    - Write `QuickLinksWidget` with `links[]` array (loaded from `StorageService` on init) and `MAX_LINKS = 20`
    - Write `addLink(label, url)` — validate label (non-empty after trim, ≤ 50 chars) and URL (non-empty, starts with `http://` or `https://`, ≤ 2048 chars); on validation failure call `renderErrors`; on success generate id, push Link, call `save()` then `renderLinks()`
    - Write `deleteLink(id)` — splice from `links`, call `save()` then `renderLinks()`
    - Write `openLink(url)` — `window.open(url, "_blank")`
    - Write `save()` — `StorageService.save("dashboard_links", links)`
    - Write `renderLinks()` — render link buttons in order; disable Add Link control and show limit message when `links.length >= MAX_LINKS`
    - Write `renderErrors(labelErr, urlErr)` — show inline error messages below label and/or URL fields
    - Write `init()` — load from storage, render links, bind Add Link form submission
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 5.2_





- [x] 9. Wire `DOMContentLoaded` and initialise all widgets in `js/script.js`
  - Add a single `DOMContentLoaded` listener that calls `GreetingWidget.init()`, `TimerWidget.init()`, `TodoWidget.init()`, `QuickLinksWidget.init()` in that order
  - Verify each widget renders its initial state without console errors on a fresh load
  - Verify that a hard page refresh restores tasks and links from Local Storage
  - _Requirements: 1.1, 2.1, 3.13, 4.8, 5.3, 5.4_

- [x] 10. Implement all CSS in `css/style.css`
  - [x] 10.1 Implement base styles and CSS custom properties
    - Define CSS variables for colour palette, font sizes (body minimum 14 px), spacing
    - Style `body`, heading typography, and common component containers
    - Ensure text-to-background contrast ratio ≥ 4.5:1 (WCAG AA) for all text elements
    - _Requirements: 6.4, 6.5_

  - [x] 10.2 Implement grid layout and responsive breakpoints
    - Multi-column CSS Grid layout for viewport ≥ 768 px
    - Single-column stacked layout for viewport < 768 px via `@media (max-width: 767px)`
    - Ensure no horizontal scrollbar at any supported viewport width
    - _Requirements: 6.1, 6.2, 6.3_

  - [x] 10.3 Implement widget-specific styles and interactive states
    - Style each widget section (`#greeting-widget`, `#timer-widget`, `#todo-widget`, `#quicklinks-widget`) with card/panel visual distinction
    - Style task rows: completed state (strikethrough + reduced opacity), edit mode (inline input)
    - Style inline error messages, timer fallback banner, Quick Links limit message
    - Add visible focus ring on all interactive elements (`button`, `input`, `a`) — do not suppress `outline`
    - _Requirements: 3.6, 2.8, 4.9, 6.6_

- [ ] 11. Final checkpoint — Ensure all tests pass and app works end-to-end
  - Open `tests/pbt.html` in a browser — all property-based tests must pass (min 100 iterations each)
  - Open `index.html`, verify all four widgets render and function correctly
  - Verify Local Storage persistence: add tasks and links, hard refresh, confirm data survives
  - Verify corrupt storage graceful degradation: set `localStorage.setItem("dashboard_tasks", "!!!")`, reload — no error thrown, empty list displayed
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for full traceability
- Property-based tests live in `tests/pbt.html` using fast-check from CDN — no npm or build step required
- Each PBT is tagged with `// Feature: todo-dashboard, Property N: <property_text>` and runs a minimum of 100 iterations
- Properties 1 and 2 are implemented as a single combined test since P2 subsumes P1's guarantees
- `crypto.randomUUID()` is preferred for ID generation; fall back to `Date.now().toString()` for older browsers
- `StorageService` errors are silently handled — no visible error is shown to the user per requirements 5.4 and 4.10

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1"] },
    { "id": 1, "tasks": ["2.2", "2.3", "3.1"] },
    { "id": 2, "tasks": ["3.2", "3.3", "3.4", "5.1"] },
    { "id": 3, "tasks": ["5.2", "6.1"] },
    { "id": 4, "tasks": ["6.2", "8.1"] },
    { "id": 5, "tasks": ["6.3", "6.4", "6.5", "6.6", "6.7", "8.2", "8.3", "10.1"] },
    { "id": 6, "tasks": ["10.2", "10.3"] }
  ]
}
```
