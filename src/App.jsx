import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import DateBar from './components/DateBar.jsx';
import StatsBar from './components/StatsBar.jsx';
import TaskForm from './components/TaskForm.jsx';
import FilterBar from './components/FilterBar.jsx';
import TaskList from './components/TaskList.jsx';
import UndoToast from './components/UndoToast.jsx';
import InsightsModal from './components/InsightsModal.jsx';
import BackupModal from './components/BackupModal.jsx';
import ShortcutsModal from './components/ShortcutsModal.jsx';
import RecurringDeleteModal from './components/RecurringDeleteModal.jsx';
import { CATEGORIES } from './data/initialTasks.js';
import {
  clearCompletedRequest,
  createTodo,
  fetchStoreData,
  importBackupRequest,
  patchTodo,
  removeTodo,
  reorderTodosRequest,
  restoreTodosRequest,
  rolloverDateTodos,
  updateCategoriesRequest,
} from './api/todosApi.js';
import { getLocalDateKey, shiftDateKey } from './utils/dateUtils.js';
import { getMilestoneInfo } from './utils/milestoneUtils.js';

const THEME_STORAGE_KEY = 'taskflow.theme.v1';
const STICKY_STORAGE_KEY = 'taskflow.sticky.v1';
const REMINDERS_STORAGE_KEY = 'taskflow.reminders.v1';
const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

function loadInitialTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function loadInitialFlag(key) {
  try {
    return localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [totalCompletedCount, setTotalCompletedCount] = useState(0);
  const [milestoneBanner, setMilestoneBanner] = useState('');
  const [dueReminderBanner, setDueReminderBanner] = useState('');
  const [categories, setCategories] = useState(CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [theme, setTheme] = useState(loadInitialTheme);
  const [stickyMode, setStickyMode] = useState(() => loadInitialFlag(STICKY_STORAGE_KEY));
  const [remindersEnabled, setRemindersEnabled] = useState(() =>
    loadInitialFlag(REMINDERS_STORAGE_KEY)
  );
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateKey());
  const [showAllDates, setShowAllDates] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('manual');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedTaskId, setHighlightedTaskId] = useState(null);
  const [undoState, setUndoState] = useState(null);
  const [activeTimerTaskId, setActiveTimerTaskId] = useState(null);
  const [activeTimerElapsed, setActiveTimerElapsed] = useState(0);
  const [showInsights, setShowInsights] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [pendingRecurringDelete, setPendingRecurringDelete] = useState(null);

  const milestoneTimerRef = useRef(null);
  const highlightTimerRef = useRef(null);
  const undoTimerRef = useRef(null);
  const titleInputRef = useRef(null);
  const searchInputRef = useRef(null);
  const channelRef = useRef(null);
  const notifiedKeysRef = useRef(new Set());

  const loadFromServer = useCallback(async () => {
    const data = await fetchStoreData();
    setTasks(data.todos || []);
    if (Number.isFinite(data.totalCompletedCount)) {
      setTotalCompletedCount(data.totalCompletedCount);
    }
    if (Array.isArray(data.categories) && data.categories.length > 0) {
      setCategories(data.categories);
    }
  }, []);

  const broadcastSync = useCallback(() => {
    channelRef.current?.postMessage({ type: 'sync', at: Date.now() });
  }, []);

  useEffect(() => {
    let active = true;
    loadFromServer()
      .then(() => {
        if (active) setErrorMessage('');
      })
      .catch((error) => {
        if (active) setErrorMessage(error.message || 'Failed to load local todos.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel('saravanan-tasks');
      channelRef.current = channel;
      channel.onmessage = () => {
        loadFromServer().catch(() => {});
      };
    }

    const handleWindowFocus = () => {
      loadFromServer().catch(() => {});
    };
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      active = false;
      window.removeEventListener('focus', handleWindowFocus);
      channelRef.current?.close();
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      if (milestoneTimerRef.current) clearTimeout(milestoneTimerRef.current);
    };
  }, [loadFromServer]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors.
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STICKY_STORAGE_KEY, String(stickyMode));
    } catch {
      // Ignore storage errors.
    }
  }, [stickyMode]);

  useEffect(() => {
    try {
      localStorage.setItem(REMINDERS_STORAGE_KEY, String(remindersEnabled));
    } catch {
      // Ignore storage errors.
    }
  }, [remindersEnabled]);

  useEffect(() => {
    if (!activeTimerTaskId) return undefined;
    const interval = setInterval(() => {
      setActiveTimerElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTimerTaskId]);

  useEffect(() => {
    if (!('Notification' in window) || !navigator.permissions?.query) return undefined;
    let permissionStatus = null;
    let active = true;

    navigator.permissions
      .query({ name: 'notifications' })
      .then((status) => {
        if (!active) return;
        permissionStatus = status;
        status.onchange = () => {
          if (status.state === 'granted') {
            setErrorMessage('');
            setRemindersEnabled(true);
          } else if (status.state === 'denied') {
            setRemindersEnabled(false);
          }
        };
      })
      .catch(() => {});

    return () => {
      active = false;
      if (permissionStatus) permissionStatus.onchange = null;
    };
  }, []);

  useEffect(() => {
    if (!remindersEnabled) return undefined;
    const checkReminders = () => {
      const now = new Date();
      const todayKey = getLocalDateKey(now);
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      for (const task of tasks) {
        if (
          !task.completed &&
          task.startDate === todayKey &&
          task.reminderTime === hhmm
        ) {
          const key = `${task.id}:${todayKey}:${hhmm}`;
          if (!notifiedKeysRef.current.has(key)) {
            notifiedKeysRef.current.add(key);
            const label = task.taskNumber ? `#${task.taskNumber} · ${task.title}` : task.title;
            setDueReminderBanner(`Reminder (${hhmm}): ${label}`);
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(`Task #${task.taskNumber || ''} Reminder`, {
                body: task.title,
              });
            }
          }
        }
      }
    };

    checkReminders();
    const timer = setInterval(checkReminders, 30000);
    return () => clearInterval(timer);
  }, [remindersEnabled, tasks]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        event.target?.isContentEditable;

      if (event.key === 'Escape') {
        setShowInsights(false);
        setShowBackup(false);
        setShowShortcuts(false);
        setPendingRecurringDelete(null);
        return;
      }

      if (isTyping) return;

      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        titleInputRef.current?.focus();
      } else if (event.key === '/') {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === 's' || event.key === 'S') {
        event.preventDefault();
        setStickyMode((prev) => !prev);
      } else if (event.key === 't' || event.key === 'T') {
        event.preventDefault();
        setShowAllDates(false);
        setSelectedDate(getLocalDateKey());
      } else if (event.key === '?') {
        event.preventDefault();
        setShowShortcuts((prev) => !prev);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const tomorrowDate = useMemo(() => shiftDateKey(selectedDate, 1), [selectedDate]);

  const tasksForDateView = useMemo(() => {
    if (showAllDates) return tasks;
    return tasks.filter(
      (task) =>
        task.pinned ||
        task.startDate === selectedDate ||
        (task.completed && task.completedDate === selectedDate)
    );
  }, [tasks, selectedDate, showAllDates]);

  const completedOnDateCount = useMemo(
    () =>
      tasks.filter(
        (task) => task.completed && task.completedDate === selectedDate
      ).length,
    [tasks, selectedDate]
  );

  const pendingOnDateCount = useMemo(
    () =>
      tasks.filter(
        (task) => !task.completed && task.startDate === selectedDate
      ).length,
    [tasks, selectedDate]
  );

  const rolledToTomorrowCount = useMemo(
    () =>
      tasks.filter(
        (task) =>
          task.startDate === tomorrowDate && task.rolledOverFrom === selectedDate
      ).length,
    [tasks, selectedDate, tomorrowDate]
  );

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const visible = tasksForDateView.filter((task) => {
      if (statusFilter === 'active' && task.completed) return false;
      if (statusFilter === 'in_progress' && (task.completed || task.status !== 'in_progress')) {
        return false;
      }
      if (statusFilter === 'completed' && !task.completed) return false;
      if (categoryFilter !== 'All' && task.category !== categoryFilter) return false;
      if (query) {
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesDescription = (task.description || '').toLowerCase().includes(query);
        const matchesId = task.taskNumber
          ? `#${task.taskNumber}`.includes(query) || String(task.taskNumber) === query
          : false;
        if (!matchesTitle && !matchesDescription && !matchesId) return false;
      }
      return true;
    });

    return [...visible].sort((a, b) => {
      const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
      if (pinDiff !== 0) return pinDiff;

      if (sortBy === 'priority') {
        return (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
      }
      if (sortBy === 'newest') {
        return (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0);
      }
      if (sortBy === 'id') {
        return (a.taskNumber || 0) - (b.taskNumber || 0);
      }
      return 0;
    });
  }, [tasksForDateView, statusFilter, categoryFilter, searchQuery, sortBy]);

  const applyPatchResult = (id, result) => {
    if (Array.isArray(result.todos)) {
      setTasks(result.todos);
    } else if (result.todo) {
      setTasks((prev) => prev.map((task) => (task.id === id ? result.todo : task)));
    }
    if (Number.isFinite(result.totalCompletedCount)) {
      const prevLatest = getMilestoneInfo(totalCompletedCount).latestMilestone || 0;
      const nextLatest = getMilestoneInfo(result.totalCompletedCount).latestMilestone || 0;
      if (nextLatest > prevLatest) {
        if (milestoneTimerRef.current) clearTimeout(milestoneTimerRef.current);
        setMilestoneBanner(`Milestone Reached: ${nextLatest} Total Todos Completed!`);
        milestoneTimerRef.current = setTimeout(() => {
          setMilestoneBanner('');
        }, 5500);
      }
      setTotalCompletedCount(result.totalCompletedCount);
    }
    broadcastSync();
  };

  const queueUndoBanner = (message, snapshot) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoState({ message, snapshot });
    undoTimerRef.current = setTimeout(() => {
      setUndoState(null);
    }, 5500);
  };

  const flushActiveTimer = async () => {
    if (!activeTimerTaskId || activeTimerElapsed <= 0) {
      setActiveTimerTaskId(null);
      setActiveTimerElapsed(0);
      return;
    }
    const targetId = activeTimerTaskId;
    const elapsed = activeTimerElapsed;
    setActiveTimerTaskId(null);
    setActiveTimerElapsed(0);

    const target = tasks.find((item) => item.id === targetId);
    if (!target) return;
    try {
      const result = await patchTodo(targetId, {
        timeSpentSeconds: (target.timeSpentSeconds || 0) + elapsed,
      });
      applyPatchResult(targetId, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to save focus time.');
    }
  };

  const handleToggleTimer = async (id) => {
    if (activeTimerTaskId === id) {
      await flushActiveTimer();
      return;
    }
    if (activeTimerTaskId) {
      await flushActiveTimer();
    }
    setActiveTimerElapsed(0);
    setActiveTimerTaskId(id);
  };

  const handleToggleReminders = async () => {
    if (remindersEnabled) {
      setRemindersEnabled(false);
      setDueReminderBanner('');
      return;
    }
    if (!('Notification' in window)) {
      setRemindersEnabled(true);
      setErrorMessage(
        'Browser Notification API is unavailable here — in-app reminder banners are enabled instead.'
      );
      return;
    }
    if (Notification.permission === 'granted') {
      setErrorMessage('');
      setRemindersEnabled(true);
      new Notification('Saravanan Tasks Alerts Enabled', {
        body: 'You will be notified when a task reminder time arrives.',
      });
      return;
    }
    if (Notification.permission === 'denied') {
      setRemindersEnabled(true);
      setErrorMessage(
        'Browser notifications are blocked for http://localhost:5173. Click the site settings icon in the address bar → Notifications → Allow (or Reset permission), then click Alerts again. In-app reminder banners are active in the meantime.'
      );
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setErrorMessage('');
      setRemindersEnabled(true);
      new Notification('Saravanan Tasks Alerts Enabled', {
        body: 'You will be notified when a task reminder time arrives.',
      });
      return;
    }
    setErrorMessage(
      permission === 'denied'
        ? 'Notification permission was blocked. Reset it from your browser address bar site settings → Notifications → Allow.'
        : 'Notification prompt was dismissed. Click Alerts again to allow notifications.'
    );
  };

  const handleAddTask = async (payload) => {
    try {
      setErrorMessage('');
      const created = await createTodo(payload);
      setTasks((prev) => [created, ...prev]);
      broadcastSync();
    } catch (error) {
      setErrorMessage(error.message || 'Failed to save task.');
    }
  };

  const handleToggleTask = async (id) => {
    const target = tasks.find((task) => task.id === id);
    if (!target) return;
    try {
      setErrorMessage('');
      const nextCompleted = !target.completed;
      let extraTimePatch = {};
      if (nextCompleted && activeTimerTaskId === id) {
        extraTimePatch = {
          timeSpentSeconds: (target.timeSpentSeconds || 0) + activeTimerElapsed,
        };
        setActiveTimerTaskId(null);
        setActiveTimerElapsed(0);
      }

      const result = await patchTodo(id, {
        completed: nextCompleted,
        ...(nextCompleted ? { completedDate: selectedDate } : {}),
        ...extraTimePatch,
      });
      applyPatchResult(id, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to update task.');
    }
  };

  const handleSetStatus = async (id, status) => {
    const target = tasks.find((task) => task.id === id);
    if (!target) return;
    try {
      setErrorMessage('');
      let extraTimePatch = {};
      if (status === 'completed' && activeTimerTaskId === id) {
        extraTimePatch = {
          timeSpentSeconds: (target.timeSpentSeconds || 0) + activeTimerElapsed,
        };
        setActiveTimerTaskId(null);
        setActiveTimerElapsed(0);
      }

      const result = await patchTodo(id, {
        status,
        ...(status === 'completed' ? { completedDate: selectedDate } : {}),
        ...extraTimePatch,
      });
      applyPatchResult(id, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to update task status.');
    }
  };

  const handleTogglePin = async (id) => {
    const target = tasks.find((task) => task.id === id);
    if (!target) return;
    try {
      setErrorMessage('');
      const result = await patchTodo(id, { pinned: !target.pinned });
      applyPatchResult(id, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to pin task.');
    }
  };

  const handleChangeNoteColor = async (id, noteColor) => {
    try {
      setErrorMessage('');
      const result = await patchTodo(id, { noteColor });
      applyPatchResult(id, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to update sticky color.');
    }
  };

  const handleUpdateTask = async (id, { title, description }) => {
    try {
      setErrorMessage('');
      const result = await patchTodo(id, { title, description });
      applyPatchResult(id, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to update task.');
    }
  };

  const handleUpdateSubtasks = async (id, subtasks) => {
    try {
      setErrorMessage('');
      const result = await patchTodo(id, { subtasks });
      applyPatchResult(id, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to update subtasks.');
    }
  };

  const handleLinkTask = async (sourceId, targetId, linkType) => {
    try {
      setErrorMessage('');
      const result = await patchTodo(sourceId, { linkTaskId: targetId, linkType });
      applyPatchResult(sourceId, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to link tasks.');
    }
  };

  const handleUnlinkTask = async (sourceId, targetId) => {
    try {
      setErrorMessage('');
      const result = await patchTodo(sourceId, { unlinkTaskId: targetId });
      applyPatchResult(sourceId, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to unlink tasks.');
    }
  };

  const handleJumpToTask = (targetId) => {
    const target = tasks.find((task) => task.id === targetId);
    if (!target) return;

    if (!showAllDates && !target.pinned && target.startDate !== selectedDate) {
      setSelectedDate(target.startDate);
    }
    if (statusFilter === 'active' && target.completed) {
      setStatusFilter('all');
    } else if (statusFilter === 'completed' && !target.completed) {
      setStatusFilter('all');
    }
    if (categoryFilter !== 'All' && target.category !== categoryFilter) {
      setCategoryFilter('All');
    }
    if (searchQuery) {
      setSearchQuery('');
    }

    setHighlightedTaskId(targetId);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedTaskId(null);
    }, 2200);

    requestAnimationFrame(() => {
      document
        .getElementById(`task-card-${targetId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const handleRolloverSingle = async (id) => {
    try {
      setErrorMessage('');
      const result = await patchTodo(id, { rolloverToNextDay: true });
      applyPatchResult(id, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to roll over task.');
    }
  };

  const handleRolloverToTomorrow = async () => {
    try {
      setErrorMessage('');
      const result = await rolloverDateTodos(selectedDate);
      setTasks(result.todos);
      broadcastSync();
    } catch (error) {
      setErrorMessage(error.message || 'Failed to roll over tasks.');
    }
  };

  const handleReorderTasks = async (orderedIds) => {
    try {
      setErrorMessage('');
      const reordered = await reorderTodosRequest(orderedIds);
      setTasks(reordered);
      broadcastSync();
    } catch (error) {
      setErrorMessage(error.message || 'Failed to reorder tasks.');
    }
  };

  const performDeleteTask = async (targetTask, scope = 'single') => {
    const deletedSnapshot =
      scope === 'series' && targetTask.seriesId
        ? tasks.filter(
            (item) => item.seriesId === targetTask.seriesId || item.id === targetTask.id
          )
        : [targetTask];

    if (deletedSnapshot.some((item) => item.id === activeTimerTaskId)) {
      setActiveTimerTaskId(null);
      setActiveTimerElapsed(0);
    }

    try {
      setErrorMessage('');
      const result = await removeTodo(targetTask.id, scope);
      if (Array.isArray(result.todos)) {
        setTasks(result.todos);
      } else {
        const deletedIds = new Set(deletedSnapshot.map((item) => item.id));
        setTasks((prev) => prev.filter((task) => !deletedIds.has(task.id)));
      }
      broadcastSync();
      const label = targetTask.taskNumber ? `#${targetTask.taskNumber}` : targetTask.title;
      const msg =
        scope === 'series' && deletedSnapshot.length > 1
          ? `Deleted ${deletedSnapshot.length} recurring events`
          : `Deleted ${label}`;
      queueUndoBanner(msg, deletedSnapshot);
    } catch (error) {
      if (error.message === 'Task not found.') {
        await loadFromServer().catch(() => {});
      }
      setErrorMessage(error.message || 'Failed to delete task.');
    }
  };

  const handleDeleteTask = async (id) => {
    const target = tasks.find((task) => task.id === id);
    if (!target) return;

    const isRecurring =
      (target.recurrence && target.recurrence !== 'none') || Boolean(target.seriesId);

    if (isRecurring) {
      const seriesCount = target.seriesId
        ? tasks.filter((item) => item.seriesId === target.seriesId || item.id === target.id)
            .length
        : 1;
      setPendingRecurringDelete({ task: target, seriesCount });
      return;
    }

    await performDeleteTask(target, 'single');
  };

  const handleClearCompleted = async () => {
    const completedSnapshot = tasks.filter((task) => task.completed);
    try {
      setErrorMessage('');
      const remaining = await clearCompletedRequest();
      setTasks(remaining);
      broadcastSync();
      if (completedSnapshot.length > 0) {
        queueUndoBanner(
          `Cleared ${completedSnapshot.length} completed task${completedSnapshot.length > 1 ? 's' : ''}`,
          completedSnapshot
        );
      }
    } catch (error) {
      setErrorMessage(error.message || 'Failed to clear completed tasks.');
    }
  };

  const handleUndoRestore = async () => {
    if (!undoState?.snapshot?.length) return;
    try {
      setErrorMessage('');
      const restored = await restoreTodosRequest(undoState.snapshot);
      setTasks(restored);
      setUndoState(null);
      broadcastSync();
    } catch (error) {
      setErrorMessage(error.message || 'Failed to restore deleted tasks.');
    }
  };

  const handleSaveCategories = async (nextCategories) => {
    try {
      setErrorMessage('');
      const saved = await updateCategoriesRequest(nextCategories);
      setCategories(saved);
      if (categoryFilter !== 'All' && !saved.includes(categoryFilter)) {
        setCategoryFilter('All');
      }
      broadcastSync();
    } catch (error) {
      setErrorMessage(error.message || 'Failed to save categories.');
    }
  };

  const handleImportBackup = async (payload) => {
    try {
      setErrorMessage('');
      const data = await importBackupRequest(payload);
      setTasks(data.todos || []);
      if (Number.isFinite(data.totalCompletedCount)) {
        setTotalCompletedCount(data.totalCompletedCount);
      }
      if (Array.isArray(data.categories)) {
        setCategories(data.categories);
      }
      broadcastSync();
    } catch (error) {
      setErrorMessage(error.message || 'Failed to import backup.');
    }
  };

  return (
    <div className={`app-shell ${stickyMode ? 'sticky-shell' : ''}`}>
      <main className="container">
        <Header
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          stickyMode={stickyMode}
          onToggleStickyMode={() => setStickyMode((prev) => !prev)}
          remindersEnabled={remindersEnabled}
          onToggleReminders={handleToggleReminders}
          onOpenInsights={() => setShowInsights(true)}
          onOpenBackup={() => setShowBackup(true)}
          onOpenShortcuts={() => setShowShortcuts(true)}
        />

        {errorMessage && (
          <div className="error-banner" role="alert">
            {errorMessage}
          </div>
        )}

        {dueReminderBanner && (
          <div className="milestone-banner" role="status">
            <span>⏰ {dueReminderBanner}</span>
            <button
              type="button"
              className="btn btn-compact btn-ghost"
              onClick={() => setDueReminderBanner('')}
              aria-label="Dismiss reminder banner"
            >
              ×
            </button>
          </div>
        )}

        {milestoneBanner && (
          <div className="milestone-banner" role="status">
            <span>★ {milestoneBanner}</span>
            <button
              type="button"
              className="btn btn-compact btn-ghost"
              onClick={() => setMilestoneBanner('')}
              aria-label="Dismiss milestone banner"
            >
              ×
            </button>
          </div>
        )}

        <DateBar
          selectedDate={selectedDate}
          showAllDates={showAllDates}
          onSelectDate={setSelectedDate}
          onToggleAllDates={setShowAllDates}
          onRolloverToTomorrow={handleRolloverToTomorrow}
          completedOnDateCount={completedOnDateCount}
          pendingOnDateCount={pendingOnDateCount}
          rolledToTomorrowCount={rolledToTomorrowCount}
        />

        {!stickyMode && (
          <StatsBar
            tasksForView={tasksForDateView}
            selectedDate={selectedDate}
            showAllDates={showAllDates}
            completedOnDateCount={completedOnDateCount}
            rolledToTomorrowCount={rolledToTomorrowCount}
            totalCompletedCount={totalCompletedCount}
          />
        )}

        <TaskForm
          selectedDate={selectedDate}
          categories={categories}
          titleInputRef={titleInputRef}
          onAddTask={handleAddTask}
        />

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <FilterBar
            categories={categories}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            sortBy={sortBy}
            onSortChange={setSortBy}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchInputRef={searchInputRef}
            hasCompleted={tasks.some((task) => task.completed)}
            onClearCompleted={handleClearCompleted}
          />

          {loading ? (
            <div className="empty-state">
              <p>Loading saved tasks from local storage file...</p>
            </div>
          ) : (
            <TaskList
              tasks={filteredTasks}
              allTasks={tasks}
              stickyMode={stickyMode}
              canReorder={sortBy === 'manual' && !searchQuery.trim()}
              activeTimerTaskId={activeTimerTaskId}
              activeTimerElapsed={activeTimerElapsed}
              highlightedTaskId={highlightedTaskId}
              onToggle={handleToggleTask}
              onSetStatus={handleSetStatus}
              onTogglePin={handleTogglePin}
              onToggleTimer={handleToggleTimer}
              onChangeNoteColor={handleChangeNoteColor}
              onUpdateTask={handleUpdateTask}
              onUpdateSubtasks={handleUpdateSubtasks}
              onLinkTask={handleLinkTask}
              onUnlinkTask={handleUnlinkTask}
              onJumpToTask={handleJumpToTask}
              onRolloverSingle={handleRolloverSingle}
              onReorderTasks={handleReorderTasks}
              onDelete={handleDeleteTask}
            />
          )}
        </section>
      </main>

      <UndoToast
        message={undoState?.message || ''}
        onUndo={handleUndoRestore}
        onDismiss={() => setUndoState(null)}
      />

      <InsightsModal
        isOpen={showInsights}
        onClose={() => setShowInsights(false)}
        tasks={tasks}
        totalCompletedCount={totalCompletedCount}
      />

      <BackupModal
        isOpen={showBackup}
        onClose={() => setShowBackup(false)}
        tasks={tasks}
        categories={categories}
        selectedDate={selectedDate}
        onSaveCategories={handleSaveCategories}
        onImportBackup={handleImportBackup}
      />

      <ShortcutsModal
        isOpen={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />

      <RecurringDeleteModal
        pendingDelete={pendingRecurringDelete}
        onDeleteSingle={async () => {
          const target = pendingRecurringDelete?.task;
          setPendingRecurringDelete(null);
          if (target) await performDeleteTask(target, 'single');
        }}
        onDeleteSeries={async () => {
          const target = pendingRecurringDelete?.task;
          setPendingRecurringDelete(null);
          if (target) await performDeleteTask(target, 'series');
        }}
        onCancel={() => setPendingRecurringDelete(null)}
      />
    </div>
  );
}
