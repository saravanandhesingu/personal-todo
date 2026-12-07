# Saravanan Tasks — A personal todo list

A React + Vite personal todo & sticky-notes application with local JSON disk persistence (`data/todos.json`), daily rollover tracking, subtasks, typed task dependencies, focus tracking, and completion milestones.

## Features
- **Task Creation & Lifecycle (`To Do → In Progress → Done`):** Add tasks with a heading, optional description, **Start Date**, optional reminder time, repeat cadence (`Daily`, `Weekdays`, `Weekly`, `Monthly`), priority (`High`, `Medium`, `Low`), and clickable category pills. Use **Start Task** / **Pause** and **✓ Complete Task** (with an **In Progress** filter tab).
- **Start Date & Rollover Tracking:** Navigate with **Prev**, **Today**, **Tomorrow**, custom dark/light calendar (`DatePicker`), or **All Dates**; automatically rolls over past-due unfinished tasks to Today and includes a clickable **Rolled over to \<date\> (View)** jump link.
- **Recurring Tasks & Safe Deletion:** Completing a recurring task spawns the next occurrence with a fresh ID; deleting a recurring task prompts for **Only this event** or **All recurring events** across dates, while non-recurring tasks delete immediately with a 5.5s **Undo** toast.
- **Persistent Numeric IDs (`#1`, `#2`, ...):** Sequential, non-reused IDs persisted in `data/todos.json` for searching (`#1`) and linking tasks.
- **Subtasks, Progress & Celebrations:** Jira-style animated subtask progress bar (`0% → 100%`), **Partially Done** status when subtasks remain open, emerald **✓ Done** completion styling (no strike-through), and mini-fireworks animations on task and subtask completion.
- **Typed Dependencies:** Bidirectional **Related to**, **Blocks**, and **Blocked by** links with jump-to-task highlighting and a confirmation check before completing a blocked task.
- **Total Completed & Milestones (`25, 50, 100, ...`):** Tracks lifetime completed tasks in `data/todos.json` with a milestone progress bar (`25, 50, 100, 150, ...`), celebration banner, and **Insights** modal (streaks, focus time, and 7-day SVG chart).
- **Sticky Notes & Browser App Mode:** Pin notes across dates, switch to **Sticky Notes** grid view with per-note color palettes, sync open tabs via `BroadcastChannel`, and install or pin as a standalone PWA (`manifest.webmanifest` + Service Worker).
- **Productivity & Backup Tools:** Per-task **Focus** timer, browser & in-app reminder **Alerts**, custom category manager, JSON backup export/import, daily Markdown export, drag-and-drop manual reordering, and **Light / Dark Mode**.

## Keyboard Shortcuts
| Key | Action |
| --- | --- |
| `N` | Focus new task heading input |
| `/` | Focus search bar |
| `S` | Toggle Sticky Notes / List View |
| `T` | Jump to Today |
| `?` | Open Keyboard Shortcuts guide |
| `Esc` | Close open popovers or modals |

## Run Locally
```bash
npm install
npm run dev
```
Then open `http://localhost:5173` in your browser. Data is saved locally to `data/todos.json` (gitignored for privacy).

## Tests & Production Build
```bash
npm test
npm run build
npm run preview
```
Or run the standalone Node server directly after building:
```bash
npm start
```

## Project Structure
- `server/` — Node file-backed JSON store (`todoStore.js`), API handler (`todoHandler.js`), and standalone server (`index.js`)
- `src/components/` — UI components (`Header`, `DateBar`, `DatePicker`, `StatsBar`, `TaskForm`, `FilterBar`, `TaskList`, `TaskItem`, `SubtaskItem`, `FireworksBurst`, `UndoToast`, `InsightsModal`, `BackupModal`, `ShortcutsModal`, `RecurringDeleteModal`)
- `src/utils/` — Local date helpers (`dateUtils.js`) and milestone calculations (`milestoneUtils.js`)
- `public/` — SVG notepad icon (`favicon.svg`), PWA manifest (`manifest.webmanifest`), and offline shell Service Worker (`sw.js`)
- `tests/` — Built-in `node --test` suites covering `dateUtils`, `milestoneUtils`, `todoStore`, and `todoHandler`
