import {
  addTodo,
  clearCompletedTodos,
  deleteTodo,
  getTodos,
  rolloverTodosForDate,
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
      if (body.length > 1024 * 1024) {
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
  if (!pathname.startsWith('/api/todos')) {
    return false;
  }

  try {
    if (req.method === 'GET' && pathname === '/api/todos') {
      const todos = await getTodos();
      sendJson(res, 200, { todos });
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
      const todo = await addTodo({ title, description, category, priority, startDate, pinned });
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
        if (typeof body.pinned === 'boolean') {
          patch.pinned = body.pinned;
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
        const todos = await deleteTodo(id);
        if (!todos) {
          sendJson(res, 404, { error: 'Task not found.' });
          return true;
        }
        sendJson(res, 200, { deletedId: id, todos });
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
