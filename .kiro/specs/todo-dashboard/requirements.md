# Requirements Document

## Introduction

The To-Do List Dashboard is a client-side web application that serves as a personal productivity hub. It provides a greeting with the current time and date, a 25-minute focus (Pomodoro) timer, a persistent to-do list, and a quick-links panel. All data is stored in the browser's Local Storage — no backend server or installation is required. The app is built with HTML, CSS, and Vanilla JavaScript, and runs in any modern browser.

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **Greeting_Widget**: The section that displays the current time, date, and a time-based greeting message.
- **Timer**: The focus timer component that counts down from 25 minutes.
- **Todo_List**: The component that manages the user's task entries.
- **Task**: A single to-do item with a text description and a completion state.
- **Quick_Links**: The component that displays user-defined shortcut buttons to external URLs.
- **Link**: A single quick-link entry consisting of a label and a URL.
- **Storage**: The browser's Local Storage API used to persist all application data.
- **UI**: The visible interface of the Dashboard rendered in the browser.

---

## Requirements

### Requirement 1: Greeting Widget

**User Story:** As a user, I want to see the current time, date, and a personalized greeting when I open the Dashboard, so that I have immediate situational context without leaving the page.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Greeting_Widget SHALL render immediately without requiring user interaction.
2. THE Greeting_Widget SHALL display the current time in HH:MM:SS (24-hour) format, updated every second.
3. THE Greeting_Widget SHALL display the current date in the format "Weekday, D Month YYYY" (e.g., "Monday, 2 June 2025"), re-evaluated on every second tick to handle midnight rollovers.
4. WHEN the local time is between 05:00:00 and 11:59:59, THE Greeting_Widget SHALL display the greeting "Good Morning".
5. WHEN the local time is between 12:00:00 and 17:59:59, THE Greeting_Widget SHALL display the greeting "Good Afternoon".
6. WHEN the local time is between 18:00:00 and 21:59:59, THE Greeting_Widget SHALL display the greeting "Good Evening".
7. WHEN the local time is between 22:00:00 and 04:59:59, THE Greeting_Widget SHALL display the greeting "Good Night".
8. WHEN the local time crosses a greeting period boundary, THE Greeting_Widget SHALL update the displayed greeting within one second of the boundary crossing.

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with Start, Stop, and Reset controls, so that I can time focused work sessions without an external tool.

#### Acceptance Criteria

1. THE Timer SHALL initialise with a countdown value of 25 minutes and 00 seconds (25:00) in a stopped (idle) state.
2. WHEN the user activates the Start control, THE Timer SHALL begin counting down in one-second intervals.
3. WHILE the Timer is running, THE Timer SHALL update the displayed MM:SS value every second.
4. WHEN the user activates the Stop control, THE Timer SHALL pause the countdown and retain the current remaining time.
5. WHEN the user activates the Reset control, THE Timer SHALL stop any active countdown, restore the displayed value to 25:00, and return the Timer to the stopped (idle) state.
6. WHEN the countdown reaches 00:00, THE Timer SHALL stop automatically and display 00:00.
7. IF the Timer reaches 00:00, THEN THE Timer SHALL play an audible alert lasting at least 1 second to signal session completion.
8. IF the Timer reaches 00:00 and audio playback is unavailable, THEN THE Timer SHALL display a visible notification banner or message indicating session completion until the user dismisses it or resets the Timer.
9. WHILE the Timer is in the stopped (idle) state, THE UI SHALL display the Start control labelled "Start" and disable the Stop control.
10. WHILE the Timer is running, THE UI SHALL display the Start control labelled "Pause" and enable the Stop control.
11. WHILE the Timer is in the paused state, THE UI SHALL display the Start control labelled "Resume" and disable the Stop control.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to add, edit, complete, and delete tasks in a persistent list, so that I can track my work items across browser sessions.

#### Acceptance Criteria

1. THE Todo_List SHALL provide an input field (max 200 characters) and an "Add" control for creating new Tasks.
2. WHEN the user submits a non-empty task description by clicking the Add control or pressing the Enter key, THE Todo_List SHALL add a new Task to the list and display it immediately.
3. IF the user attempts to submit an empty task description, THEN THE Todo_List SHALL reject the submission and display an inline error message.
4. WHEN the user begins typing in the task input field while an inline error message is displayed, THE Todo_List SHALL clear the error message.
5. IF the user attempts to submit a task description exceeding 200 characters, THEN THE Todo_List SHALL reject the submission and display an inline error message indicating the character limit.
6. WHEN the user activates the complete control on a Task, THE Todo_List SHALL toggle the Task's completion state and apply a visual distinction (strikethrough and reduced opacity) to completed Tasks.
7. WHEN the user activates the edit control on a Task, THE Todo_List SHALL replace the Task's display text with an editable input field pre-filled with the current description.
8. WHEN the user confirms an edited Task description that is non-empty, THE Todo_List SHALL update the Task's stored description and return to display mode.
9. IF the user confirms an edited Task description that is empty, THEN THE Todo_List SHALL reject the update, retain the original description, and display an inline error message.
10. WHEN the user cancels an edit by pressing the Escape key or activating a Cancel control, THE Todo_List SHALL discard all changes and return the Task to display mode with the original description.
11. WHEN the user activates the delete control on a Task, THE Todo_List SHALL remove the Task from the list permanently.
12. WHEN any Task is added, edited, completed, or deleted, THE Storage SHALL persist the full updated task list to Local Storage.
13. WHEN the Dashboard loads, THE Todo_List SHALL read all saved Tasks from Local Storage and render them with their stored completion states.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want to save and access my favourite website URLs as clickable buttons on the Dashboard, so that I can navigate to them in one click without bookmarks.

#### Acceptance Criteria

1. THE Quick_Links SHALL provide an input form with a label field (max 50 characters) and a URL field (max 2048 characters), and an "Add Link" control.
2. WHEN the user submits a non-empty label and a valid URL (beginning with `http://` or `https://`), THE Quick_Links SHALL add a new Link button to the panel.
3. IF the user submits a missing or empty label, THEN THE Quick_Links SHALL reject the submission and display an inline error message below the label field.
4. IF the user submits a URL that is empty or does not begin with `http://` or `https://`, THEN THE Quick_Links SHALL reject the submission and display an inline error message below the URL field.
5. WHEN the user activates a Link button, THE Dashboard SHALL open the associated URL in a new browser tab.
6. WHEN the user activates the delete control on a Link, THE Quick_Links SHALL remove that Link from the panel.
7. WHEN any Link is added or deleted, THE Storage SHALL persist the full updated link list to Local Storage.
8. WHEN the Dashboard loads, THE Quick_Links SHALL read all saved Links from Local Storage and render them as buttons in the order they were saved.
9. WHEN the total number of saved Links reaches 20, THE Quick_Links SHALL disable the Add Link control and display a message indicating the maximum limit has been reached.
10. IF Local Storage is unavailable or its data is corrupted on load, THEN THE Quick_Links SHALL render as an empty panel without throwing a runtime error.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want all my tasks and quick links to survive a page refresh, so that I do not lose my data between sessions.

#### Acceptance Criteria

1. THE Storage SHALL store Task data as a JSON-serialised array under the Local Storage key `dashboard_tasks`.
2. THE Storage SHALL store Link data as a JSON-serialised array under the Local Storage key `dashboard_links`.
3. WHEN the Dashboard loads, THE Storage SHALL deserialise the data stored under `dashboard_tasks` and `dashboard_links` and render the resulting Task and Link items in their respective UI components.
4. IF the value stored under `dashboard_tasks` or `dashboard_links` is absent, is not valid JSON, or is not a JSON array, THEN THE Storage SHALL independently initialise that key's data set to an empty array, render an empty list for that component, and display no visible error to the user, without affecting the data set of the other key.

---

### Requirement 6: Layout and Responsive Design

**User Story:** As a user, I want the Dashboard to be visually clean and usable on different screen sizes, so that it works whether I use it in a browser tab or as a browser extension popup.

#### Acceptance Criteria

1. THE UI SHALL arrange the four main components (Greeting Widget, Timer, To-Do List, Quick Links) in a clear visual hierarchy on a single page without horizontal scrolling at any supported viewport width.
2. WHEN the viewport width is 768 px or wider, THE UI SHALL display components in a multi-column grid layout.
3. WHEN the viewport width is below 768 px, THE UI SHALL display components in a single-column stacked layout.
4. THE UI SHALL use a consistent colour palette, readable font sizes (minimum 14 px for body text), and a contrast ratio of at least 4.5:1 between text and background colours (WCAG AA).
5. WHEN the Dashboard first loads, THE UI SHALL display styled content immediately with no visible flash of unstyled content.
6. THE UI SHALL provide a visible focus indicator on all interactive elements (buttons, inputs, links) when they receive keyboard focus.
7. THE UI SHALL include only one CSS file located at `css/style.css` and only one JavaScript file located at `js/script.js`.
