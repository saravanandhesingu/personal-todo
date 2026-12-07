import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInitialTasks } from '../src/data/initialTasks.js';
import {
  getLocalDateKey,
  isValidDateKey,
  shiftDateKey,
} from '../src/utils/dateUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(__dirname, '..', 'data');
export const TODOS_FILE = path.join(DATA_DIR, 'todos.json');

let writeQueue = Promise.resolve();

function enqueue(operation) {
  const next = writeQueue.then(operation, operation);
  writeQueue = next.catch(() => {});
  return next;
}

function normalizeSubtasks(rawSubtasks) {
  if (!Array.isArray(rawSubtasks)) return [];
  return rawSubtasks
    .filter((sub) => sub && typeof sub.title === 'string' && sub.title.trim())
    .map((sub, index) => ({
      id: typeof sub.id === 'string' && sub.id ? sub.id : `sub-${Date.now()}-${index}`,
      title: sub.title.trim(),
      completed: Boolean(sub.completed),
    }));
}

function normalizeLinkedIds(rawIds, selfId) {
  if (!Array.isArray(rawIds)) return [];
  const unique = new Set();
  for (const id of rawIds) {
    if (typeof id === 'string' && id && id !== selfId) {
      unique.add(id);
    }
  }
  return [...unique];
}

function normalizeTodo(rawTodo, todayKey) {
  const fallbackDate = rawTodo.createdAt
    ? getLocalDateKey(new Date(rawTodo.createdAt))
    : todayKey;
  const rawDate = rawTodo.startDate ?? rawTodo.dueDate;
  const startDate = isValidDateKey(rawDate) ? rawDate : fallbackDate;
  const completed = Boolean(rawTodo.completed);
  let completedDate = null;
  let completedAt = null;

  if (completed) {
    completedAt = rawTodo.completedAt || rawTodo.createdAt || new Date().toISOString();
    completedDate = isValidDateKey(rawTodo.completedDate)
      ? rawTodo.completedDate
      : getLocalDateKey(new Date(completedAt));
  }

  const taskNumber =
    Number.isInteger(rawTodo.taskNumber) && rawTodo.taskNumber > 0
      ? rawTodo.taskNumber
      : null;

  const { dueDate: _legacyDueDate, ...rest } = rawTodo;
  return {
    ...rest,
    taskNumber,
    description: typeof rawTodo.description === 'string' ? rawTodo.description : '',
    completed,
    pinned: Boolean(rawTodo.pinned),
    startDate,
    completedDate,
    completedAt,
    rolledOverFrom: isValidDateKey(rawTodo.rolledOverFrom)
      ? rawTodo.rolledOverFrom
      : null,
    rolledOverCount: Number.isFinite(rawTodo.rolledOverCount)
      ? rawTodo.rolledOverCount
      : 0,
    subtasks: normalizeSubtasks(rawTodo.subtasks),
    linkedTaskIds: normalizeLinkedIds(rawTodo.linkedTaskIds, rawTodo.id),
  };
}

function assignMissingNumbers(todos, storedNextNumber) {
  let changed = false;
  let maxNumber = 0;

  for (const todo of todos) {
    if (todo.taskNumber && todo.taskNumber > maxNumber) {
      maxNumber = todo.taskNumber;
    }
  }

  const missingIndices = [];
  todos.forEach((todo, index) => {
    if (!todo.taskNumber) {
      missingIndices.push(index);
    }
  });

  // Assign numbers in chronological order (oldest task gets the lowest number).
  missingIndices.sort((a, b) => {
    const timeA = Date.parse(todos[a].createdAt || '') || 0;
    const timeB = Date.parse(todos[b].createdAt || '') || 0;
    return timeA - timeB;
  });

  const nextTodos = [...todos];
  let cursor = maxNumber;
  for (const idx of missingIndices) {
    cursor += 1;
    nextTodos[idx] = { ...nextTodos[idx], taskNumber: cursor };
    changed = true;
  }

  const minNext = Math.max(maxNumber, cursor) + 1;
  const nextNumber =
    Number.isInteger(storedNextNumber) && storedNextNumber >= minNext
      ? storedNextNumber
      : minNext;
  if (nextNumber !== storedNextNumber) {
    changed = true;
  }

  return { nextTodos, nextNumber, changed };
}

function applyAutoRollover(todos, storedNextNumber, todayKey) {
  let changed = false;
  const validIds = new Set(todos.map((item) => item?.id).filter(Boolean));

  const normalizedList = todos.map((rawTodo) => {
    const normalized = normalizeTodo(rawTodo, todayKey);
    const cleanedLinks = normalized.linkedTaskIds.filter((id) => validIds.has(id));
    const todo =
      cleanedLinks.length === normalized.linkedTaskIds.length
        ? normalized
        : { ...normalized, linkedTaskIds: cleanedLinks };

    if (
      'dueDate' in rawTodo ||
      !Array.isArray(rawTodo.subtasks) ||
      !Array.isArray(rawTodo.linkedTaskIds) ||
      cleanedLinks.length !== (rawTodo.linkedTaskIds || []).length ||
      todo.startDate !== rawTodo.startDate ||
      todo.completedDate !== rawTodo.completedDate ||
      todo.rolledOverCount !== rawTodo.rolledOverCount ||
      todo.taskNumber !== rawTodo.taskNumber
    ) {
      changed = true;
    }

    if (!todo.completed && todo.startDate < todayKey) {
      changed = true;
      return {
        ...todo,
        rolledOverFrom: todo.startDate,
        rolledOverCount: todo.rolledOverCount + 1,
        startDate: todayKey,
      };
    }

    return todo;
  });

  const {
    nextTodos,
    nextNumber,
    changed: numberingChanged,
  } = assignMissingNumbers(normalizedList, storedNextNumber);

  return {
    todos: nextTodos,
    nextNumber,
    changed: changed || numberingChanged,
  };
}

async function saveStoreState({ nextNumber, todos }) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(
    TODOS_FILE,
    `${JSON.stringify({ nextNumber, todos }, null, 2)}\n`,
    'utf8'
  );
}

async function readStoreState() {
  const todayKey = getLocalDateKey();
  try {
    const raw = await readFile(TODOS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const isLegacyArray = Array.isArray(parsed);
    const rawTodos = isLegacyArray
      ? parsed
      : Array.isArray(parsed?.todos)
        ? parsed.todos
        : createInitialTasks(todayKey);
    const storedNextNumber = isLegacyArray ? null : parsed?.nextNumber;

    const result = applyAutoRollover(rawTodos, storedNextNumber, todayKey);
    if (isLegacyArray || result.changed) {
      await saveStoreState({ nextNumber: result.nextNumber, todos: result.todos });
    }
    return { nextNumber: result.nextNumber, todos: result.todos };
  } catch (error) {
    if (error.code === 'ENOENT') {
      const starter = createInitialTasks(todayKey);
      const state = { nextNumber: starter.length + 1, todos: starter };
      await saveStoreState(state);
      return state;
    }
    throw error;
  }
}

export function getTodos() {
  return enqueue(async () => {
    const state = await readStoreState();
    return state.todos;
  });
}

export function addTodo({ title, description = '', category, priority, startDate, pinned = false }) {
  return enqueue(async () => {
    const state = await readStoreState();
    const targetDate = isValidDateKey(startDate) ? startDate : getLocalDateKey();

    let candidateNumber = state.nextNumber;
    const existingIds = new Set(state.todos.map((item) => item.id));
    while (existingIds.has(String(candidateNumber))) {
      candidateNumber += 1;
    }

    const newTodo = {
      id: String(candidateNumber),
      taskNumber: candidateNumber,
      title,
      description,
      category,
      priority,
      completed: false,
      pinned: Boolean(pinned),
      startDate: targetDate,
      completedDate: null,
      completedAt: null,
      rolledOverFrom: null,
      rolledOverCount: 0,
      subtasks: [],
      linkedTaskIds: [],
      createdAt: new Date().toISOString(),
    };
    const updated = [newTodo, ...state.todos];
    await saveStoreState({ nextNumber: candidateNumber + 1, todos: updated });
    return newTodo;
  });
}

export function updateTodo(id, patch) {
  return enqueue(async () => {
    const state = await readStoreState();
    const todayKey = getLocalDateKey();
    const targetExists = state.todos.some((todo) => todo.id === id);
    if (!targetExists) return null;

    let updatedTodo = null;
    let updated = state.todos.map((todo) => {
      if (todo.id !== id) return todo;

      const next = { ...todo };
      if (typeof patch.title === 'string') {
        next.title = patch.title;
      }
      if (typeof patch.description === 'string') {
        next.description = patch.description;
      }
      if (typeof patch.pinned === 'boolean') {
        next.pinned = patch.pinned;
      }
      if (Array.isArray(patch.subtasks)) {
        next.subtasks = normalizeSubtasks(patch.subtasks);
      }

      if (typeof patch.completed === 'boolean') {
        next.completed = patch.completed;
        if (patch.completed) {
          next.completedAt = new Date().toISOString();
          next.completedDate = isValidDateKey(patch.completedDate)
            ? patch.completedDate
            : todayKey;
        } else {
          next.completedAt = null;
          next.completedDate = null;
        }
      }

      if (patch.rolloverToNextDay && !next.completed) {
        next.rolledOverFrom = next.startDate;
        next.rolledOverCount = (next.rolledOverCount || 0) + 1;
        next.startDate = shiftDateKey(next.startDate, 1);
      } else if (isValidDateKey(patch.startDate)) {
        next.startDate = patch.startDate;
      }

      updatedTodo = next;
      return next;
    });

    if (typeof patch.linkTaskId === 'string' && patch.linkTaskId !== id) {
      const peerExists = updated.some((todo) => todo.id === patch.linkTaskId);
      if (peerExists) {
        updated = updated.map((todo) => {
          if (todo.id === id) {
            const linkedTaskIds = normalizeLinkedIds(
              [...(todo.linkedTaskIds || []), patch.linkTaskId],
              id
            );
            updatedTodo = { ...todo, linkedTaskIds };
            return updatedTodo;
          }
          if (todo.id === patch.linkTaskId) {
            return {
              ...todo,
              linkedTaskIds: normalizeLinkedIds(
                [...(todo.linkedTaskIds || []), id],
                todo.id
              ),
            };
          }
          return todo;
        });
      }
    }

    if (typeof patch.unlinkTaskId === 'string') {
      updated = updated.map((todo) => {
        if (todo.id === id) {
          const linkedTaskIds = (todo.linkedTaskIds || []).filter(
            (itemId) => itemId !== patch.unlinkTaskId
          );
          updatedTodo = { ...todo, linkedTaskIds };
          return updatedTodo;
        }
        if (todo.id === patch.unlinkTaskId) {
          return {
            ...todo,
            linkedTaskIds: (todo.linkedTaskIds || []).filter(
              (itemId) => itemId !== id
            ),
          };
        }
        return todo;
      });
    }

    await saveStoreState({ nextNumber: state.nextNumber, todos: updated });
    return { todo: updatedTodo, todos: updated };
  });
}

export function rolloverTodosForDate(fromDate) {
  return enqueue(async () => {
    const state = await readStoreState();
    const sourceDate = isValidDateKey(fromDate) ? fromDate : getLocalDateKey();
    const toDate = shiftDateKey(sourceDate, 1);
    let movedCount = 0;

    const updated = state.todos.map((todo) => {
      if (!todo.completed && todo.startDate === sourceDate) {
        movedCount += 1;
        return {
          ...todo,
          rolledOverFrom: sourceDate,
          rolledOverCount: (todo.rolledOverCount || 0) + 1,
          startDate: toDate,
        };
      }
      return todo;
    });

    if (movedCount > 0) {
      await saveStoreState({ nextNumber: state.nextNumber, todos: updated });
    }

    return { todos: updated, movedCount, fromDate: sourceDate, toDate };
  });
}

export function deleteTodo(id) {
  return enqueue(async () => {
    const state = await readStoreState();
    const remaining = state.todos.filter((todo) => todo.id !== id);
    if (remaining.length === state.todos.length) return null;
    const cleaned = remaining.map((todo) => ({
      ...todo,
      linkedTaskIds: (todo.linkedTaskIds || []).filter((linkedId) => linkedId !== id),
    }));
    await saveStoreState({ nextNumber: state.nextNumber, todos: cleaned });
    return cleaned;
  });
}

export function clearCompletedTodos() {
  return enqueue(async () => {
    const state = await readStoreState();
    const remaining = state.todos.filter((todo) => !todo.completed);
    const remainingIds = new Set(remaining.map((todo) => todo.id));
    const cleaned = remaining.map((todo) => ({
      ...todo,
      linkedTaskIds: (todo.linkedTaskIds || []).filter((linkedId) =>
        remainingIds.has(linkedId)
      ),
    }));
    await saveStoreState({ nextNumber: state.nextNumber, todos: cleaned });
    return cleaned;
  });
}
