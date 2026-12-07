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

export async function fetchStoreData() {
  return requestJson('/api/todos');
}

export async function createTodo({
  title,
  description,
  category,
  priority,
  startDate,
  recurrence,
  reminderTime,
  noteColor,
}) {
  const data = await requestJson('/api/todos', {
    method: 'POST',
    body: JSON.stringify({
      title,
      description,
      category,
      priority,
      startDate,
      recurrence,
      reminderTime,
      noteColor,
    }),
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

export async function reorderTodosRequest(orderedIds) {
  const data = await requestJson('/api/todos/reorder', {
    method: 'POST',
    body: JSON.stringify({ orderedIds }),
  });
  return data.todos;
}

export async function restoreTodosRequest(todos) {
  const data = await requestJson('/api/todos/restore', {
    method: 'POST',
    body: JSON.stringify({ todos }),
  });
  return data.todos;
}

export async function updateCategoriesRequest(categories) {
  const data = await requestJson('/api/categories', {
    method: 'PUT',
    body: JSON.stringify({ categories }),
  });
  return data.categories;
}

export async function importBackupRequest(payload) {
  return requestJson('/api/todos/import', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function removeTodo(id, scope = 'single') {
  return requestJson(
    `/api/todos/${encodeURIComponent(id)}?scope=${encodeURIComponent(scope)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function clearCompletedRequest() {
  const data = await requestJson('/api/todos/clear-completed', {
    method: 'POST',
  });
  return data.todos;
}
