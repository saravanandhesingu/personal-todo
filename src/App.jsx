import { useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import DateBar from './components/DateBar.jsx';
import StatsBar from './components/StatsBar.jsx';
import TaskForm from './components/TaskForm.jsx';
import FilterBar from './components/FilterBar.jsx';
import TaskList from './components/TaskList.jsx';
import {
  clearCompletedRequest,
  createTodo,
  fetchTodos,
  patchTodo,
  removeTodo,
  rolloverDateTodos,
} from './api/todosApi.js';
import { getLocalDateKey, shiftDateKey } from './utils/dateUtils.js';

const THEME_STORAGE_KEY = 'taskflow.theme.v1';
const STICKY_STORAGE_KEY = 'taskflow.sticky.v1';

function loadInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function loadInitialStickyMode() {
  try {
    return localStorage.getItem(STICKY_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [theme, setTheme] = useState(loadInitialTheme);
  const [stickyMode, setStickyMode] = useState(loadInitialStickyMode);
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateKey());
  const [showAllDates, setShowAllDates] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedTaskId, setHighlightedTaskId] = useState(null);
  const highlightTimerRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchTodos()
      .then((todos) => {
        if (!active) return;
        setTasks(todos);
        setErrorMessage('');
      })
      .catch((error) => {
        if (!active) return;
        setErrorMessage(error.message || 'Failed to load local todos.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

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

    return [...visible].sort(
      (a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
    );
  }, [tasksForDateView, statusFilter, categoryFilter, searchQuery]);

  const applyPatchResult = (id, result) => {
    if (Array.isArray(result.todos)) {
      setTasks(result.todos);
    } else if (result.todo) {
      setTasks((prev) => prev.map((task) => (task.id === id ? result.todo : task)));
    }
  };

  const handleAddTask = async ({ title, description, category, priority, startDate }) => {
    try {
      setErrorMessage('');
      const created = await createTodo({ title, description, category, priority, startDate });
      setTasks((prev) => [created, ...prev]);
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
      const result = await patchTodo(id, {
        completed: nextCompleted,
        ...(nextCompleted ? { completedDate: selectedDate } : {}),
      });
      applyPatchResult(id, result);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to update task.');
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

  const handleLinkTask = async (sourceId, targetId) => {
    try {
      setErrorMessage('');
      const result = await patchTodo(sourceId, { linkTaskId: targetId });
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
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current);
    }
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
    } catch (error) {
      setErrorMessage(error.message || 'Failed to roll over tasks.');
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      setErrorMessage('');
      const result = await removeTodo(id);
      if (Array.isArray(result.todos)) {
        setTasks(result.todos);
      } else {
        setTasks((prev) => prev.filter((task) => task.id !== id));
      }
    } catch (error) {
      setErrorMessage(error.message || 'Failed to delete task.');
    }
  };

  const handleClearCompleted = async () => {
    try {
      setErrorMessage('');
      const remaining = await clearCompletedRequest();
      setTasks(remaining);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to clear completed tasks.');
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
        />

        {errorMessage && (
          <div className="error-banner" role="alert">
            {errorMessage}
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
          />
        )}

        <TaskForm selectedDate={selectedDate} onAddTask={handleAddTask} />

        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <FilterBar
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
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
              highlightedTaskId={highlightedTaskId}
              onToggle={handleToggleTask}
              onTogglePin={handleTogglePin}
              onUpdateTask={handleUpdateTask}
              onUpdateSubtasks={handleUpdateSubtasks}
              onLinkTask={handleLinkTask}
              onUnlinkTask={handleUnlinkTask}
              onJumpToTask={handleJumpToTask}
              onRolloverSingle={handleRolloverSingle}
              onDelete={handleDeleteTask}
            />
          )}
        </section>
      </main>
    </div>
  );
}
