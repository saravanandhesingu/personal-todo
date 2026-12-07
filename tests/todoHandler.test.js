import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

let tempDir;
let handler;
let store;

function invokeHandler(method, url, body) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;

    const headers = {};
    let rawBody = '';
    const res = {
      statusCode: 200,
      setHeader(name, value) {
        headers[name.toLowerCase()] = value;
      },
      end(chunk = '') {
        rawBody += chunk;
        resolve({
          statusCode: this.statusCode,
          headers,
          json: rawBody ? JSON.parse(rawBody) : null,
        });
      },
    };

    handler(req, res)
      .then((handled) => {
        if (!handled) reject(new Error(`Unhandled route: ${method} ${url}`));
      })
      .catch(reject);

    queueMicrotask(() => {
      if (body !== undefined) {
        req.emit('data', JSON.stringify(body));
      }
      req.emit('end');
    });
  });
}

before(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), 'saravanan-handler-test-'));
  process.env.TODOS_DATA_DIR = tempDir;
  store = await import('../server/todoStore.js');
  ({ handleTodoApiRequest: handler } = await import('../server/todoHandler.js'));
});

after(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

describe('todoHandler DELETE scopes', () => {
  it('deletes single occurrence and entire recurring series via query param', async () => {
    const first = await store.addTodo({
      title: 'API Daily Test',
      startDate: '2026-12-07',
      recurrence: 'daily',
    });
    const completed = await store.updateTodo(first.id, {
      completed: true,
      completedDate: '2026-12-07',
    });
    const second = completed.spawnedTodo;

    const delSeries = await invokeHandler(
      'DELETE',
      `/api/todos/${first.id}?scope=series`
    );
    assert.equal(delSeries.statusCode, 200);
    assert.equal(delSeries.json.scope, 'series');
    assert.equal(delSeries.json.todos.some((t) => t.id === first.id), false);
    assert.equal(delSeries.json.todos.some((t) => t.id === second.id), false);
  });
});
