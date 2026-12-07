import {
  addTodo,
  clearCompletedTodos,
  deleteTodo,
  getTodos,
  resetTodos,
  updateTodo,
} from './todoStore.js';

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
        sendJson(res, 400, { error: 'Task title is required.' });
        return true;
      }
      const category = typeof body.category === 'string' ? body.category : 'Work';
      const priority = typeof body.priority === 'string' ? body.priority : 'Medium';
      const todo = await addTodo({ title, category, priority });
      sendJson(res, 201, { todo });
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/todos/clear-completed') {
      const todos = await clearCompletedTodos();
      sendJson(res, 200, { todos });
      return true;
    }

    if (req.method === 'POST' && pathname === '/api/todos/reset') {
      const todos = await resetTodos();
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
        if (typeof body.title === 'string') {
          const trimmed = body.title.trim();
          if (!trimmed) {
            sendJson(res, 400, { error: 'Task title cannot be empty.' });
            return true;
          }
          patch.title = trimmed;
        }
        const todo = await updateTodo(id, patch);
        if (!todo) {
          sendJson(res, 404, { error: 'Task not found.' });
          return true;
        }
        sendJson(res, 200, { todo });
        return true;
      }

      if (req.method === 'DELETE') {
        const removed = await deleteTodo(id);
        if (!removed) {
          sendJson(res, 404, { error: 'Task not found.' });
          return true;
        }
        sendJson(res, 200, { deletedId: id });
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
