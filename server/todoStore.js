import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INITIAL_TASKS } from '../src/data/initialTasks.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(__dirname, '..', 'data');
export const TODOS_FILE = path.join(DATA_DIR, 'todos.json');

let writeQueue = Promise.resolve();

function enqueue(operation) {
  const next = writeQueue.then(operation, operation);
  writeQueue = next.catch(() => {});
  return next;
}

async function ensureTodosFile() {
  try {
    const raw = await readFile(TODOS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_TASKS;
  } catch (error) {
    if (error.code === 'ENOENT') {
      await saveTodos(INITIAL_TASKS);
      return [...INITIAL_TASKS];
    }
    throw error;
  }
}

async function saveTodos(todos) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(TODOS_FILE, `${JSON.stringify(todos, null, 2)}\n`, 'utf8');
}

export function getTodos() {
  return enqueue(() => ensureTodosFile());
}

export function addTodo({ title, category, priority }) {
  return enqueue(async () => {
    const todos = await ensureTodosFile();
    const newTodo = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      category,
      priority,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    const updated = [newTodo, ...todos];
    await saveTodos(updated);
    return newTodo;
  });
}

export function updateTodo(id, patch) {
  return enqueue(async () => {
    const todos = await ensureTodosFile();
    let updatedTodo = null;
    const updated = todos.map((todo) => {
      if (todo.id !== id) return todo;
      updatedTodo = {
        ...todo,
        ...(typeof patch.title === 'string' ? { title: patch.title } : {}),
        ...(typeof patch.completed === 'boolean' ? { completed: patch.completed } : {}),
      };
      return updatedTodo;
    });
    if (!updatedTodo) return null;
    await saveTodos(updated);
    return updatedTodo;
  });
}

export function deleteTodo(id) {
  return enqueue(async () => {
    const todos = await ensureTodosFile();
    const updated = todos.filter((todo) => todo.id !== id);
    if (updated.length === todos.length) return false;
    await saveTodos(updated);
    return true;
  });
}

export function clearCompletedTodos() {
  return enqueue(async () => {
    const todos = await ensureTodosFile();
    const updated = todos.filter((todo) => !todo.completed);
    await saveTodos(updated);
    return updated;
  });
}

export function resetTodos() {
  return enqueue(async () => {
    const starter = INITIAL_TASKS.map((task) => ({ ...task }));
    await saveTodos(starter);
    return starter;
  });
}
