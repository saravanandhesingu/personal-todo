import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CATEGORIES,
  RECURRENCE_OPTIONS,
  STICKY_COLORS,
  createInitialTasks,
} from '../src/data/initialTasks.js';
import {
  getLocalDateKey,
  getNextRecurrenceDate,
  isValidDateKey,
  shiftDateKey,
} from '../src/utils/dateUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = process.env.TODOS_DATA_DIR
  ? path.resolve(process.env.TODOS_DATA_DIR)
  : path.resolve(__dirname, '..', 'data');
export const TODOS_FILE = path.join(DATA_DIR, 'todos.json');

const VALID_RECURRENCE = new Set(RECURRENCE_OPTIONS.map((item) => item.value));
const VALID_COLORS = new Set(STICKY_COLORS);
const VALID_LINK_TYPES = new Set(['related', 'blocks', 'blocked_by']);
const VALID_STATUSES = new Set(['todo', 'in_progress', 'completed']);
const TIME_PATTERN = /^\d{2}:\d{2}$/;

let writeQueue = Promise.resolve();

function enqueue(operation) {
  const next = writeQueue.then(operation, operation);
  writeQueue = next.catch(() => {});
  return next;
}

function getReciprocalLinkType(type) {
  if (type === 'blocks') return 'blocked_by';
  if (type === 'blocked_by') return 'blocks';
  return 'related';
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

function normalizeLinks(rawLinks, rawLinkedTaskIds, selfId) {
  const linkMap = new Map();

  if (Array.isArray(rawLinks)) {
    for (const entry of rawLinks) {
      if (!entry || typeof entry.targetId !== 'string' || !entry.targetId) continue;
      if (entry.targetId === selfId) continue;
      const type = VALID_LINK_TYPES.has(entry.type) ? entry.type : 'related';
      linkMap.set(entry.targetId, { targetId: entry.targetId, type });
    }
  }

  if (Array.isArray(rawLinkedTaskIds)) {
    for (const id of rawLinkedTaskIds) {
      if (typeof id === 'string' && id && id !== selfId && !linkMap.has(id)) {
        linkMap.set(id, { targetId: id, type: 'related' });
      }
    }
  }

  const links = [...linkMap.values()];
  return {
    links,
    linkedTaskIds: links.map((link) => link.targetId),
  };
}

function normalizeCategories(rawCategories) {
  if (!Array.isArray(rawCategories)) return [...CATEGORIES];
  const unique = [];
  const seen = new Set();
  for (const item of rawCategories) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.toLowerCase() === 'all') continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(trimmed);
    }
  }
  return unique.length > 0 ? unique : [...CATEGORIES];
}

function normalizeTodo(rawTodo, todayKey) {
  const fallbackDate = rawTodo.createdAt
    ? getLocalDateKey(new Date(rawTodo.createdAt))
    : todayKey;
  const rawDate = rawTodo.startDate ?? rawTodo.dueDate;
  const startDate = isValidDateKey(rawDate) ? rawDate : fallbackDate;
  const completed = Boolean(rawTodo.completed || rawTodo.status === 'completed');
  const status = completed
    ? 'completed'
    : rawTodo.status === 'in_progress'
      ? 'in_progress'
      : 'todo';
  const startedAt =
    typeof rawTodo.startedAt === 'string' && rawTodo.startedAt
      ? rawTodo.startedAt
      : null;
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

  const { links, linkedTaskIds } = normalizeLinks(
    rawTodo.links,
    rawTodo.linkedTaskIds,
    rawTodo.id
  );

  const { dueDate: _legacyDueDate, ...rest } = rawTodo;
  return {
    ...rest,
    taskNumber,
    description: typeof rawTodo.description === 'string' ? rawTodo.description : '',
    status,
    completed,
    startedAt,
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
    recurrence: VALID_RECURRENCE.has(rawTodo.recurrence) ? rawTodo.recurrence : 'none',
    seriesId:
      typeof rawTodo.seriesId === 'string' && rawTodo.seriesId
        ? rawTodo.seriesId
        : null,
    reminderTime:
      typeof rawTodo.reminderTime === 'string' && TIME_PATTERN.test(rawTodo.reminderTime)
        ? rawTodo.reminderTime
        : null,
    timeSpentSeconds:
      Number.isFinite(rawTodo.timeSpentSeconds) && rawTodo.timeSpentSeconds >= 0
        ? Math.floor(rawTodo.timeSpentSeconds)
        : 0,
    noteColor: VALID_COLORS.has(rawTodo.noteColor) ? rawTodo.noteColor : 'auto',
    subtasks: normalizeSubtasks(rawTodo.subtasks),
    links,
    linkedTaskIds,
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

function pruneBrokenLinks(todos) {
  const validIds = new Set(todos.map((item) => item?.id).filter(Boolean));
  let changed = false;

  const cleaned = todos.map((todo) => {
    const nextLinks = (todo.links || []).filter((link) => validIds.has(link.targetId));
    if (nextLinks.length !== (todo.links || []).length) {
      changed = true;
      return {
        ...todo,
        links: nextLinks,
        linkedTaskIds: nextLinks.map((link) => link.targetId),
      };
    }
    return todo;
  });

  return { cleaned, changed };
}

function assignMissingSeriesIds(todos) {
  let changed = false;
  const keyToSeries = new Map();

  for (const todo of todos) {
    if (todo.recurrence !== 'none' && todo.seriesId) {
      const key = `${todo.title.trim().toLowerCase()}::${todo.recurrence}`;
      if (!keyToSeries.has(key)) {
        keyToSeries.set(key, todo.seriesId);
      }
    }
  }

  const nextTodos = todos.map((todo) => {
    if (todo.recurrence === 'none' || todo.seriesId) return todo;
    const key = `${todo.title.trim().toLowerCase()}::${todo.recurrence}`;
    let seriesId = keyToSeries.get(key);
    if (!seriesId) {
      seriesId = `series-${todo.taskNumber || todo.id}`;
      keyToSeries.set(key, seriesId);
    }
    changed = true;
    return { ...todo, seriesId };
  });

  return { todos: nextTodos, changed };
}

function applyAutoRollover(todos, storedNextNumber, todayKey) {
  let changed = false;
  const normalizedList = todos.map((rawTodo) => {
    const todo = normalizeTodo(rawTodo, todayKey);
    if (
      'dueDate' in rawTodo ||
      !Array.isArray(rawTodo.subtasks) ||
      !Array.isArray(rawTodo.links) ||
      !Array.isArray(rawTodo.linkedTaskIds) ||
      todo.startDate !== rawTodo.startDate ||
      todo.completedDate !== rawTodo.completedDate ||
      todo.rolledOverCount !== rawTodo.rolledOverCount ||
      todo.taskNumber !== rawTodo.taskNumber ||
      todo.recurrence !== rawTodo.recurrence ||
      todo.noteColor !== rawTodo.noteColor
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

  const { cleaned, changed: linkPruned } = pruneBrokenLinks(normalizedList);
  const {
    nextTodos,
    nextNumber,
    changed: numberingChanged,
  } = assignMissingNumbers(cleaned, storedNextNumber);
  const { todos: withSeries, changed: seriesChanged } = assignMissingSeriesIds(nextTodos);

  return {
    todos: withSeries,
    nextNumber,
    changed: changed || linkPruned || numberingChanged || seriesChanged,
  };
}

async function saveStoreState({ nextNumber, totalCompletedCount = 0, categories, todos }) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(
    TODOS_FILE,
    `${JSON.stringify({ nextNumber, totalCompletedCount, categories, todos }, null, 2)}\n`,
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
    const categories = normalizeCategories(isLegacyArray ? null : parsed?.categories);
    const categoriesChanged =
      !isLegacyArray &&
      (!Array.isArray(parsed?.categories) ||
        JSON.stringify(parsed.categories) !== JSON.stringify(categories));

    const result = applyAutoRollover(rawTodos, storedNextNumber, todayKey);
    const activeCompleted = result.todos.filter((item) => item.completed).length;
    const rawTotalCompleted =
      !isLegacyArray && Number.isFinite(parsed?.totalCompletedCount)
        ? Math.floor(parsed.totalCompletedCount)
        : 0;
    const totalCompletedCount = Math.max(rawTotalCompleted, activeCompleted);
    const totalCompletedChanged =
      isLegacyArray || parsed?.totalCompletedCount !== totalCompletedCount;

    if (isLegacyArray || result.changed || categoriesChanged || totalCompletedChanged) {
      await saveStoreState({
        nextNumber: result.nextNumber,
        totalCompletedCount,
        categories,
        todos: result.todos,
      });
    }
    return {
      nextNumber: result.nextNumber,
      totalCompletedCount,
      categories,
      todos: result.todos,
    };
  } catch (error) {
    if (error.code === 'ENOENT') {
      const starter = createInitialTasks(todayKey);
      const state = {
        nextNumber: starter.length + 1,
        totalCompletedCount: starter.filter((item) => item.completed).length,
        categories: [...CATEGORIES],
        todos: starter,
      };
      await saveStoreState(state);
      return state;
    }
    throw error;
  }
}

function allocateNextNumber(startCandidate, todos) {
  let candidate = startCandidate;
  const existingIds = new Set(todos.map((item) => item.id));
  const existingNumbers = new Set(todos.map((item) => item.taskNumber));
  while (existingIds.has(String(candidate)) || existingNumbers.has(candidate)) {
    candidate += 1;
  }
  return candidate;
}

export function getStoreData() {
  return enqueue(async () => {
    const state = await readStoreState();
    return {
      todos: state.todos,
      categories: state.categories,
      totalCompletedCount: state.totalCompletedCount,
    };
  });
}

export function getTodos() {
  return enqueue(async () => {
    const state = await readStoreState();
    return state.todos;
  });
}

export function addTodo({
  title,
  description = '',
  category = 'Work',
  priority = 'Medium',
  startDate,
  pinned = false,
  recurrence = 'none',
  reminderTime = null,
  noteColor = 'auto',
}) {
  return enqueue(async () => {
    const state = await readStoreState();
    const targetDate = isValidDateKey(startDate) ? startDate : getLocalDateKey();
    const taskNumber = allocateNextNumber(state.nextNumber, state.todos);

    const normalizedRecurrence = VALID_RECURRENCE.has(recurrence) ? recurrence : 'none';
    const newTodo = {
      id: String(taskNumber),
      taskNumber,
      title,
      description,
      category,
      priority,
      status: 'todo',
      completed: false,
      startedAt: null,
      pinned: Boolean(pinned),
      startDate: targetDate,
      completedDate: null,
      completedAt: null,
      rolledOverFrom: null,
      rolledOverCount: 0,
      recurrence: normalizedRecurrence,
      seriesId: normalizedRecurrence !== 'none' ? `series-${taskNumber}` : null,
      reminderTime:
        typeof reminderTime === 'string' && TIME_PATTERN.test(reminderTime)
          ? reminderTime
          : null,
      timeSpentSeconds: 0,
      noteColor: VALID_COLORS.has(noteColor) ? noteColor : 'auto',
      subtasks: [],
      links: [],
      linkedTaskIds: [],
      createdAt: new Date().toISOString(),
    };
    const updated = [newTodo, ...state.todos];
    await saveStoreState({
      nextNumber: taskNumber + 1,
      totalCompletedCount: state.totalCompletedCount,
      categories: state.categories,
      todos: updated,
    });
    return newTodo;
  });
}

export function updateTodo(id, patch) {
  return enqueue(async () => {
    const state = await readStoreState();
    const todayKey = getLocalDateKey();
    const existingTarget = state.todos.find((todo) => todo.id === id);
    if (!existingTarget) return null;

    const wasCompleted = Boolean(existingTarget.completed);
    let nextNumber = state.nextNumber;
    let updatedTodo = null;
    let spawnedTodo = null;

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
      if (VALID_RECURRENCE.has(patch.recurrence)) {
        next.recurrence = patch.recurrence;
        if (patch.recurrence === 'none') {
          next.seriesId = null;
        } else if (!next.seriesId) {
          next.seriesId = `series-${next.taskNumber || next.id}`;
        }
      }
      if (patch.reminderTime === null) {
        next.reminderTime = null;
      } else if (
        typeof patch.reminderTime === 'string' &&
        TIME_PATTERN.test(patch.reminderTime)
      ) {
        next.reminderTime = patch.reminderTime;
      }
      if (VALID_COLORS.has(patch.noteColor)) {
        next.noteColor = patch.noteColor;
      }
      if (Number.isFinite(patch.timeSpentSeconds) && patch.timeSpentSeconds >= 0) {
        next.timeSpentSeconds = Math.floor(patch.timeSpentSeconds);
      }
      if (Array.isArray(patch.subtasks)) {
        next.subtasks = normalizeSubtasks(patch.subtasks);
      }

      if (VALID_STATUSES.has(patch.status)) {
        next.status = patch.status;
        if (patch.status === 'in_progress') {
          next.completed = false;
          next.completedAt = null;
          next.completedDate = null;
          next.startedAt = next.startedAt || new Date().toISOString();
        } else if (patch.status === 'todo') {
          next.completed = false;
          next.completedAt = null;
          next.completedDate = null;
        } else if (patch.status === 'completed') {
          next.completed = true;
          next.startedAt = next.startedAt || new Date().toISOString();
          next.completedAt = new Date().toISOString();
          next.completedDate = isValidDateKey(patch.completedDate)
            ? patch.completedDate
            : todayKey;
        }
      } else if (typeof patch.completed === 'boolean') {
        next.completed = patch.completed;
        if (patch.completed) {
          next.status = 'completed';
          next.startedAt = next.startedAt || new Date().toISOString();
          next.completedAt = new Date().toISOString();
          next.completedDate = isValidDateKey(patch.completedDate)
            ? patch.completedDate
            : todayKey;
        } else {
          next.status = 'todo';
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

    // Spawn the next occurrence when a recurring task transitions to completed.
    if (!wasCompleted && updatedTodo?.completed && updatedTodo.recurrence !== 'none') {
      const resolvedSeriesId =
        updatedTodo.seriesId || `series-${updatedTodo.taskNumber || updatedTodo.id}`;
      if (!updatedTodo.seriesId) {
        updatedTodo = { ...updatedTodo, seriesId: resolvedSeriesId };
        updated = updated.map((item) => (item.id === updatedTodo.id ? updatedTodo : item));
      }
      const nextNum = allocateNextNumber(nextNumber, updated);
      const nextDate = getNextRecurrenceDate(
        updatedTodo.startDate,
        updatedTodo.recurrence
      );
      spawnedTodo = {
        ...updatedTodo,
        id: String(nextNum),
        taskNumber: nextNum,
        seriesId: resolvedSeriesId,
        status: 'todo',
        completed: false,
        startedAt: null,
        startDate: nextDate,
        completedDate: null,
        completedAt: null,
        rolledOverFrom: null,
        rolledOverCount: 0,
        timeSpentSeconds: 0,
        subtasks: (updatedTodo.subtasks || []).map((sub, index) => ({
          id: `sub-${Date.now()}-${index}`,
          title: sub.title,
          completed: false,
        })),
        links: [],
        linkedTaskIds: [],
        createdAt: new Date().toISOString(),
      };
      updated = [spawnedTodo, ...updated];
      nextNumber = nextNum + 1;
    }

    if (typeof patch.linkTaskId === 'string' && patch.linkTaskId !== id) {
      const peerExists = updated.some((todo) => todo.id === patch.linkTaskId);
      if (peerExists) {
        const linkType = VALID_LINK_TYPES.has(patch.linkType)
          ? patch.linkType
          : 'related';
        const reciprocalType = getReciprocalLinkType(linkType);

        updated = updated.map((todo) => {
          if (todo.id === id) {
            const filtered = (todo.links || []).filter(
              (item) => item.targetId !== patch.linkTaskId
            );
            const links = [...filtered, { targetId: patch.linkTaskId, type: linkType }];
            updatedTodo = {
              ...todo,
              links,
              linkedTaskIds: links.map((item) => item.targetId),
            };
            return updatedTodo;
          }
          if (todo.id === patch.linkTaskId) {
            const filtered = (todo.links || []).filter(
              (item) => item.targetId !== id
            );
            const links = [...filtered, { targetId: id, type: reciprocalType }];
            return {
              ...todo,
              links,
              linkedTaskIds: links.map((item) => item.targetId),
            };
          }
          return todo;
        });
      }
    }

    if (typeof patch.unlinkTaskId === 'string') {
      updated = updated.map((todo) => {
        if (todo.id === id) {
          const links = (todo.links || []).filter(
            (item) => item.targetId !== patch.unlinkTaskId
          );
          updatedTodo = {
            ...todo,
            links,
            linkedTaskIds: links.map((item) => item.targetId),
          };
          return updatedTodo;
        }
        if (todo.id === patch.unlinkTaskId) {
          const links = (todo.links || []).filter((item) => item.targetId !== id);
          return {
            ...todo,
            links,
            linkedTaskIds: links.map((item) => item.targetId),
          };
        }
        return todo;
      });
    }

    let totalCompletedCount = state.totalCompletedCount;
    if (!wasCompleted && updatedTodo?.completed) {
      totalCompletedCount += 1;
    } else if (wasCompleted && updatedTodo && !updatedTodo.completed) {
      totalCompletedCount = Math.max(0, totalCompletedCount - 1);
    }

    await saveStoreState({
      nextNumber,
      totalCompletedCount,
      categories: state.categories,
      todos: updated,
    });
    return { todo: updatedTodo, todos: updated, spawnedTodo, totalCompletedCount };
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
      await saveStoreState({
        nextNumber: state.nextNumber,
        totalCompletedCount: state.totalCompletedCount,
        categories: state.categories,
        todos: updated,
      });
    }

    return { todos: updated, movedCount, fromDate: sourceDate, toDate };
  });
}

export function reorderTodos(orderedIds) {
  return enqueue(async () => {
    const state = await readStoreState();
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return state.todos;
    }

    const byId = new Map(state.todos.map((todo) => [todo.id, todo]));
    const reordered = [];
    const seen = new Set();

    for (const id of orderedIds) {
      if (byId.has(id) && !seen.has(id)) {
        reordered.push(byId.get(id));
        seen.add(id);
      }
    }
    for (const todo of state.todos) {
      if (!seen.has(todo.id)) {
        reordered.push(todo);
      }
    }

    await saveStoreState({
      nextNumber: state.nextNumber,
      totalCompletedCount: state.totalCompletedCount,
      categories: state.categories,
      todos: reordered,
    });
    return reordered;
  });
}

export function restoreTodos(todosToRestore) {
  return enqueue(async () => {
    const state = await readStoreState();
    if (!Array.isArray(todosToRestore) || todosToRestore.length === 0) {
      return state.todos;
    }

    const todayKey = getLocalDateKey();
    const existingIds = new Set(state.todos.map((item) => item.id));
    const additions = todosToRestore
      .filter((item) => item && typeof item.id === 'string' && !existingIds.has(item.id))
      .map((item) => normalizeTodo(item, todayKey));

    if (additions.length === 0) {
      return state.todos;
    }

    const merged = [...additions, ...state.todos];
    const { cleaned } = pruneBrokenLinks(merged);
    const { nextTodos, nextNumber } = assignMissingNumbers(cleaned, state.nextNumber);

    await saveStoreState({
      nextNumber,
      totalCompletedCount: state.totalCompletedCount,
      categories: state.categories,
      todos: nextTodos,
    });
    return nextTodos;
  });
}

export function updateCategories(nextCategories) {
  return enqueue(async () => {
    const state = await readStoreState();
    const categories = normalizeCategories(nextCategories);
    await saveStoreState({
      nextNumber: state.nextNumber,
      totalCompletedCount: state.totalCompletedCount,
      categories,
      todos: state.todos,
    });
    return categories;
  });
}

export function importStoreBackup({ todos, categories, mode = 'merge' }) {
  return enqueue(async () => {
    const state = await readStoreState();
    const todayKey = getLocalDateKey();
    const incomingTodos = Array.isArray(todos)
      ? todos
          .filter((item) => item && typeof item.title === 'string' && item.title.trim())
          .map((item) => normalizeTodo(item, todayKey))
      : [];

    let combinedTodos;
    if (mode === 'replace') {
      combinedTodos = incomingTodos;
    } else {
      const existingIds = new Set(state.todos.map((item) => item.id));
      const newOnes = incomingTodos.filter((item) => !existingIds.has(item.id));
      combinedTodos = [...newOnes, ...state.todos];
    }

    const { cleaned } = pruneBrokenLinks(combinedTodos);
    const { nextTodos, nextNumber } = assignMissingNumbers(cleaned, state.nextNumber);
    const nextCategories = Array.isArray(categories)
      ? normalizeCategories(
          mode === 'replace' ? categories : [...state.categories, ...categories]
        )
      : state.categories;

    const importedCompleted = nextTodos.filter((item) => item.completed).length;
    const nextTotalCompleted =
      mode === 'replace'
        ? importedCompleted
        : Math.max(state.totalCompletedCount, importedCompleted);

    await saveStoreState({
      nextNumber,
      totalCompletedCount: nextTotalCompleted,
      categories: nextCategories,
      todos: nextTodos,
    });
    return {
      todos: nextTodos,
      categories: nextCategories,
      totalCompletedCount: nextTotalCompleted,
    };
  });
}

export function deleteTodo(id, scope = 'single') {
  return enqueue(async () => {
    const state = await readStoreState();
    const target = state.todos.find((todo) => todo.id === id);
    if (!target) return null;

    const remaining =
      scope === 'series' && target.seriesId
        ? state.todos.filter(
            (todo) => todo.seriesId !== target.seriesId && todo.id !== id
          )
        : state.todos.filter((todo) => todo.id !== id);

    const { cleaned } = pruneBrokenLinks(remaining);
    await saveStoreState({
      nextNumber: state.nextNumber,
      totalCompletedCount: state.totalCompletedCount,
      categories: state.categories,
      todos: cleaned,
    });
    return cleaned;
  });
}

export function clearCompletedTodos() {
  return enqueue(async () => {
    const state = await readStoreState();
    const remaining = state.todos.filter((todo) => !todo.completed);
    const { cleaned } = pruneBrokenLinks(remaining);
    await saveStoreState({
      nextNumber: state.nextNumber,
      totalCompletedCount: state.totalCompletedCount,
      categories: state.categories,
      todos: cleaned,
    });
    return cleaned;
  });
}
