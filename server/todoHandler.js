import {
  addTodo,
  clearCompletedTodos,
  deleteTodo,
  getStoreData,
  importStoreBackup,
  reorderTodos,
  restoreTodos,
  rolloverTodosForDate,
  updateCategories,
  updateTodo,
} from './todoStore.js';
import { isValidDateKey } from '../src/utils/dateUtils.js';

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) {
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      if (!body.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

export async function handleTodoApiRequest(req, res) {
  const url = new URL(req.url || '/', 'http://localhost');
  const pathname = url.pathname;
  if (!pathname.startsWith('/api/todos') && pathname !== '/api/categories') {
    return false;
  }

  try {
    if (req.method === 'GET' && pathname === '/api/todos') {
      const data = await getStoreData();
      sendJson(res, 200, data);
      return true;
    }

    if (req.method === 'PUT' && pathname === '/api/categories') {
      const body = await readJsonBody(req);
      const categories = await updateCategories(body.categories);
      sendJson(res, 200, { categories });
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/todos') {
      const body = await readJsonBody(req);
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      if (!title) {
        sendJson(res, 400, { error: 'Task heading is required.' });
        return true;
      }
      const description = typeof body.description === 'string' ? body.description.trim() : '';
      const category = typeof body.category === 'string' ? body.category : 'Work';
      const priority = typeof body.priority === 'string' ? body.priority : 'Medium';
      const rawStartDate = body.startDate ?? body.dueDate;
      const startDate = isValidDateKey(rawStartDate) ? rawStartDate : undefined;
      const pinned = Boolean(body.pinned);
      const recurrence = typeof body.recurrence === 'string' ? body.recurrence : 'none';
      const reminderTime = typeof body.reminderTime === 'string' ? body.reminderTime : null;
      const noteColor = typeof body.noteColor === 'string' ? body.noteColor : 'auto';
      const todo = await addTodo({
        title,
        description,
        category,
        priority,
        startDate,
        pinned,
        recurrence,
        reminderTime,
        noteColor,
      });
      sendJson(res, 201, { todo });
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/todos/rollover') {
      const body = await readJsonBody(req);
      const fromDate = isValidDateKey(body.fromDate) ? body.fromDate : undefined;
      const result = await rolloverTodosForDate(fromDate);
      sendJson(res, 200, result);
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/todos/reorder') {
      const body = await readJsonBody(req);
      const todos = await reorderTodos(body.orderedIds);
      sendJson(res, 200, { todos });
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/todos/restore') {
      const body = await readJsonBody(req);
      const todos = await restoreTodos(body.todos);
      sendJson(res, 200, { todos });
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/todos/import') {
      const body = await readJsonBody(req);
      const result = await importStoreBackup({
        todos: body.todos,
        categories: body.categories,
        mode: body.mode === 'replace' ? 'replace' : 'merge',
      });
      sendJson(res, 200, result);
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/todos/clear-completed') {
      const todos = await clearCompletedTodos();
      sendJson(res, 200, { todos });
      return true;
    }

    const match = pathname.match(/^\/api\/todos\/([^/]+)$/);
    if (match) {
      const id = decodeURIComponent(match[1]);

      if (req.method === 'PATCH') {
        const body = await readJsonBody(req);
        const patch = {};
        if (typeof body.completed === 'boolean') {
          patch.completed = body.completed;
        }
        if (typeof body.status === 'string') {
          patch.status = body.status;
        }
        if (typeof body.pinned === 'boolean') {
          patch.pinned = body.pinned;
        }
        if (typeof body.recurrence === 'string') {
          patch.recurrence = body.recurrence;
        }
        if (body.reminderTime === null || typeof body.reminderTime === 'string') {
          patch.reminderTime = body.reminderTime;
        }
        if (typeof body.noteColor === 'string') {
          patch.noteColor = body.noteColor;
        }
        if (Number.isFinite(body.timeSpentSeconds)) {
          patch.timeSpentSeconds = body.timeSpentSeconds;
        }
        if (isValidDateKey(body.completedDate)) {
          patch.completedDate = body.completedDate;
        }
        if (typeof body.rolloverToNextDay === 'boolean') {
          patch.rolloverToNextDay = body.rolloverToNextDay;
        }
        const rawStartDate = body.startDate ?? body.dueDate;
        if (isValidDateKey(rawStartDate)) {
          patch.startDate = rawStartDate;
        }
        if (typeof body.title === 'string') {
          const trimmed = body.title.trim();
          if (!trimmed) {
            sendJson(res, 400, { error: 'Task heading cannot be empty.' });
            return true;
          }
          patch.title = trimmed;
        }
        if (typeof body.description === 'string') {
          patch.description = body.description.trim();
        }
        if (Array.isArray(body.subtasks)) {
          patch.subtasks = body.subtasks;
        }
        if (typeof body.linkTaskId === 'string') {
          patch.linkTaskId = body.linkTaskId;
        }
        if (typeof body.linkType === 'string') {
          patch.linkType = body.linkType;
        }
        if (typeof body.unlinkTaskId === 'string') {
          patch.unlinkTaskId = body.unlinkTaskId;
        }

        const result = await updateTodo(id, patch);
        if (!result) {
          sendJson(res, 404, { error: 'Task not found.' });
          return true;
        }
        sendJson(res, 200, result);
        return true;
      }

      if (req.method === 'DELETE') {
        const scope = url.searchParams.get('scope') === 'series' ? 'series' : 'single';
        const todos = await deleteTodo(id, scope);
        if (!todos) {
          sendJson(res, 404, { error: 'Task not found.' });
          return true;
        }
        sendJson(res, 200, { deletedId: id, scope, todos });
        return true;
      }
    }

    sendJson(res, 405, { error: 'Method not allowed.' });
    return true;
  } catch (error) {
    sendJson(res, 500, { error: error.message || 'Internal server error' });
    return true;
  }
}
