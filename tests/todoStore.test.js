import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

let tempDir;
let store;

before(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), 'saravanan-tasks-test-'));
  process.env.TODOS_DATA_DIR = tempDir;
  store = await import('../server/todoStore.js');
});

after(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

describe('todoStore', () => {
  it('assigns non-reused sequential numeric IDs across adds and deletes', async () => {
    const first = await store.addTodo({ title: 'First task', startDate: '2026-12-07' });
    const second = await store.addTodo({ title: 'Second task', startDate: '2026-12-07' });
    assert.equal(second.taskNumber, first.taskNumber + 1);
    assert.equal(second.id, String(second.taskNumber));

    await store.deleteTodo(second.id);
    const third = await store.addTodo({ title: 'Third task', startDate: '2026-12-07' });
    assert.equal(third.taskNumber, second.taskNumber + 1);
  });

  it('spawns next occurrence when a recurring task is completed', async () => {
    const recurring = await store.addTodo({
      title: 'Daily standup',
      startDate: '2026-12-07',
      recurrence: 'daily',
    });

    const result = await store.updateTodo(recurring.id, {
      completed: true,
      completedDate: '2026-12-07',
    });

    assert.equal(result.todo.completed, true);
    assert.ok(result.spawnedTodo);
    assert.equal(result.spawnedTodo.completed, false);
    assert.equal(result.spawnedTodo.startDate, '2026-12-08');
    assert.equal(result.spawnedTodo.recurrence, 'daily');
    assert.notEqual(result.spawnedTodo.id, recurring.id);
  });

  it('creates reciprocal typed links and prunes on delete', async () => {
    const a = await store.addTodo({ title: 'Task A', startDate: '2026-12-07' });
    const b = await store.addTodo({ title: 'Task B', startDate: '2026-12-07' });

    const linked = await store.updateTodo(a.id, {
      linkTaskId: b.id,
      linkType: 'blocks',
    });

    const updatedA = linked.todos.find((t) => t.id === a.id);
    const updatedB = linked.todos.find((t) => t.id === b.id);
    assert.deepEqual(updatedA.links, [{ targetId: b.id, type: 'blocks' }]);
    assert.deepEqual(updatedB.links, [{ targetId: a.id, type: 'blocked_by' }]);

    const afterDelete = await store.deleteTodo(a.id);
    const remainingB = afterDelete.find((t) => t.id === b.id);
    assert.deepEqual(remainingB.links, []);
    assert.deepEqual(remainingB.linkedTaskIds, []);
  });

  it('supports restore, custom categories, and rollover', async () => {
    const item = await store.addTodo({ title: 'Rollover item', startDate: '2026-12-07' });
    await store.deleteTodo(item.id);

    const restored = await store.restoreTodos([item]);
    assert.ok(restored.some((t) => t.id === item.id));

    const rollover = await store.rolloverTodosForDate('2026-12-07');
    const moved = rollover.todos.find((t) => t.id === item.id);
    assert.equal(moved.startDate, '2026-12-08');
    assert.equal(moved.rolledOverFrom, '2026-12-07');

    const cats = await store.updateCategories(['Work', 'Fitness']);
    assert.deepEqual(cats, ['Work', 'Fitness']);
  });

  it('transitions task status from todo -> in_progress -> completed', async () => {
    const task = await store.addTodo({ title: 'Lifecycle task', startDate: '2026-12-07' });
    assert.equal(task.status, 'todo');
    assert.equal(task.completed, false);
    assert.equal(task.startedAt, null);

    const started = await store.updateTodo(task.id, { status: 'in_progress' });
    assert.equal(started.todo.status, 'in_progress');
    assert.equal(started.todo.completed, false);
    assert.ok(started.todo.startedAt);

    const done = await store.updateTodo(task.id, {
      status: 'completed',
      completedDate: '2026-12-07',
    });
    assert.equal(done.todo.status, 'completed');
    assert.equal(done.todo.completed, true);
    assert.equal(done.todo.completedDate, '2026-12-07');
  });

  it('permanently deletes rolled-over tasks and supports single vs series delete for recurring tasks', async () => {
    const rolled = await store.addTodo({ title: 'Rolled task', startDate: '2026-12-06' });
    await store.rolloverTodosForDate('2026-12-06');
    await store.deleteTodo(rolled.id, 'single');
    const afterRolledDelete = await store.getTodos();
    assert.equal(afterRolledDelete.some((t) => t.id === rolled.id), false);

    const seriesFirst = await store.addTodo({
      title: 'Daily habit',
      startDate: '2026-12-07',
      recurrence: 'daily',
    });
    const completed = await store.updateTodo(seriesFirst.id, {
      completed: true,
      completedDate: '2026-12-07',
    });
    const seriesSecond = completed.spawnedTodo;
    assert.equal(seriesFirst.seriesId, seriesSecond.seriesId);

    // Deleting single keeps the other occurrence
    await store.deleteTodo(seriesFirst.id, 'single');
    const afterSingle = await store.getTodos();
    assert.equal(afterSingle.some((t) => t.id === seriesFirst.id), false);
    assert.equal(afterSingle.some((t) => t.id === seriesSecond.id), true);

    // Deleting series removes all remaining occurrences
    const third = await store.updateTodo(seriesSecond.id, {
      completed: true,
      completedDate: '2026-12-08',
    });
    await store.deleteTodo(seriesSecond.id, 'series');
    const afterSeries = await store.getTodos();
    assert.equal(afterSeries.some((t) => t.id === seriesSecond.id), false);
    assert.equal(afterSeries.some((t) => t.id === third.spawnedTodo.id), false);
  });

  it('tracks totalCompletedCount across completions and keeps earned count after delete', async () => {
    const before = await store.getStoreData();
    const startCount = before.totalCompletedCount;

    const item = await store.addTodo({ title: 'Milestone item', startDate: '2026-12-07' });
    const done = await store.updateTodo(item.id, {
      completed: true,
      completedDate: '2026-12-07',
    });
    assert.equal(done.totalCompletedCount, startCount + 1);

    // Deleting a completed task preserves lifetime totalCompletedCount
    await store.deleteTodo(item.id, 'single');
    const after = await store.getStoreData();
    assert.equal(after.totalCompletedCount, startCount + 1);
  });
});
