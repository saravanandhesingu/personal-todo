# Saravanan Tasks — A personal todo list

A lightweight, interactive React + Vite personal todo application with local disk persistence (`data/todos.json`) and daily date/rollover tracking.

## Features
- Add tasks with a **Start Date**, category (`Work`, `Personal`, `Learning`, `Errands`), and priority (`High`, `Medium`, `Low`)
- Navigate by start date (**Prev**, **Today**, **Tomorrow**, date picker, or **All Dates**)
- Track how many tasks were **Completed** on a given date, how many are **Pending**, and how many were **Rolled over to tomorrow**
- Automatically rolls over unfinished past-due tasks to Today on startup, or roll over unfinished tasks manually (per-task **→ Tomorrow** or bulk **Roll Over Unfinished**)
- **Local Disk Persistence:** All changes are saved to `data/todos.json` via the local `/api/todos` endpoints
- **Persistent Numeric Task IDs (`#1`, `#2`, ...):** Every task gets a sequential, non-reused ID stored in `data/todos.json` for easy search and task linking
- **Subtasks & Linked Tasks:** Break any task into checklist subtasks and link related tasks bidirectionally to jump between connected work
- **Sticky Notes & Pinning:** Pin priority notes to keep them at the top across dates, and toggle **Sticky Notes** mode in the header (or install/pin the app in your browser via `manifest.webmanifest`)
- **Light / Dark Mode** toggle

## Run Locally
```bash
npm install
npm run dev
```
Then open `http://localhost:5173` in your browser.

## Production Build
```bash
npm run build
npm run preview
```
Or run the standalone Node server directly after building:
```bash
npm start
```
