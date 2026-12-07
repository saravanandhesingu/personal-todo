async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export async function fetchTodos() {
  const data = await requestJson('/api/todos');
  return data.todos;
}

export async function createTodo({ title, description, category, priority, startDate }) {
  const data = await requestJson('/api/todos', {
    method: 'POST',
    body: JSON.stringify({ title, description, category, priority, startDate }),
  });
  return data.todo;
}

export async function patchTodo(id, patch) {
  return requestJson(`/api/todos/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function rolloverDateTodos(fromDate) {
  return requestJson('/api/todos/rollover', {
    method: 'POST',
    body: JSON.stringify({ fromDate }),
  });
}

export async function removeTodo(id) {
  return requestJson(`/api/todos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function clearCompletedRequest() {
  const data = await requestJson('/api/todos/clear-completed', {
    method: 'POST',
  });
  return data.todos;
}
