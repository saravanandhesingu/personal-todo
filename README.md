# TaskFlow — Sample React App

A lightweight, interactive React + Vite sample application with local disk persistence (`data/todos.json`).

## Features
- Add tasks with category (`Work`, `Personal`, `Learning`, `Errands`) and priority (`High`, `Medium`, `Low`)
- Toggle completion, edit titles inline (`Enter` to save, `Esc` to cancel), and delete tasks
- Filter by status (`All`, `Active`, `Completed`), category, and search query
- **Local Disk Persistence:** Every add, edit, toggle, or delete is saved to `data/todos.json` via the local `/api/todos` endpoints, so your todos persist across server restarts
- **Light / Dark Mode** toggle and **Reset Sample** action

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
