import { getLocalDateKey } from '../utils/dateUtils.js';

export const CATEGORIES = ['Work', 'Personal', 'Learning', 'Errands'];

export const PRIORITIES = ['High', 'Medium', 'Low'];

export function createInitialTasks(todayKey = getLocalDateKey()) {
  const nowIso = new Date().toISOString();
  return [
    {
      id: '1',
      taskNumber: 1,
      title: 'Explore the sample React components in src/',
      description: 'Review App.jsx and src/components/ to see how tasks and local storage sync work.',
      category: 'Learning',
      priority: 'High',
      completed: false,
      pinned: true,
      startDate: todayKey,
      completedDate: null,
      completedAt: null,
      rolledOverFrom: null,
      rolledOverCount: 0,
      subtasks: [
        { id: 'sub-1', title: 'Inspect App.jsx state flow', completed: true },
        { id: 'sub-2', title: 'Check server/todoStore.js persistence', completed: false },
      ],
      linkedTaskIds: ['2'],
      createdAt: nowIso,
    },
    {
      id: '2',
      taskNumber: 2,
      title: 'Test adding, editing, and filtering tasks locally',
      description: 'Add a task with a heading and description, then test category filters and rollover.',
      category: 'Work',
      priority: 'Medium',
      completed: false,
      pinned: false,
      startDate: todayKey,
      completedDate: null,
      completedAt: null,
      rolledOverFrom: null,
      rolledOverCount: 0,
      subtasks: [],
      linkedTaskIds: ['1'],
      createdAt: nowIso,
    },
    {
      id: '3',
      taskNumber: 3,
      title: 'Toggle light and dark theme in the header',
      description: 'Switch themes in the top-right header to preview light and dark styling.',
      category: 'Personal',
      priority: 'Low',
      completed: true,
      pinned: false,
      startDate: todayKey,
      completedDate: todayKey,
      completedAt: nowIso,
      rolledOverFrom: null,
      rolledOverCount: 0,
      subtasks: [],
      linkedTaskIds: [],
      createdAt: nowIso,
    },
  ];
}
