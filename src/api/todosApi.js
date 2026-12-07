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

export async function createTodo({ title, category, priority }) {
  const data = await requestJson('/api/todos', {
    method: 'POST',
    body: JSON.stringify({ title, category, priority }),
  });
  return data.todo;
}

export async function patchTodo(id, patch) {
  const data = await requestJson(`/api/todos/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return data.todo;
}

export async function removeTodo(id) {
  await requestJson(`/api/todos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function clearCompletedRequest() {
  const data = await requestJson('/api/todos/clear-completed', {
    method: 'POST',
  });
  return data.todos;
}

export async function resetTodosRequest() {
  const data = await requestJson('/api/todos/reset', {
    method: 'POST',
  });
  return data.todos;
}
