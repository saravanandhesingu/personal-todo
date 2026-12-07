import { useEffect, useMemo, useState } from 'react';
import Header from './components/Header.jsx';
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
  resetTodosRequest,
} from './api/todosApi.js';

const THEME_STORAGE_KEY = 'taskflow.theme.v1';

function loadInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [theme, setTheme] = useState(loadInitialTheme);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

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

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter === 'active' && task.completed) return false;
      if (statusFilter === 'completed' && !task.completed) return false;
      if (categoryFilter !== 'All' && task.category !== categoryFilter) return false;
      if (query && !task.title.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [tasks, statusFilter, categoryFilter, searchQuery]);

  const handleAddTask = async ({ title, category, priority }) => {
    try {
      setErrorMessage('');
      const created = await createTodo({ title, category, priority });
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
      const updated = await patchTodo(id, { completed: !target.completed });
      setTasks((prev) => prev.map((task) => (task.id === id ? updated : task)));
    } catch (error) {
      setErrorMessage(error.message || 'Failed to update task.');
    }
  };

  const handleUpdateTitle = async (id, title) => {
    try {
      setErrorMessage('');
      const updated = await patchTodo(id, { title });
      setTasks((prev) => prev.map((task) => (task.id === id ? updated : task)));
    } catch (error) {
      setErrorMessage(error.message || 'Failed to rename task.');
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      setErrorMessage('');
      await removeTodo(id);
      setTasks((prev) => prev.filter((task) => task.id !== id));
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

  const handleResetSample = async () => {
    try {
      setErrorMessage('');
      const starter = await resetTodosRequest();
      setTasks(starter);
      setStatusFilter('all');
      setCategoryFilter('All');
      setSearchQuery('');
    } catch (error) {
      setErrorMessage(error.message || 'Failed to reset starter tasks.');
    }
  };

  return (
    <div className="app-shell">
      <main className="container">
        <Header
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          onResetSample={handleResetSample}
        />

        {errorMessage && (
          <div className="error-banner" role="alert">
            {errorMessage}
          </div>
        )}

        <StatsBar tasks={tasks} />

        <TaskForm onAddTask={handleAddTask} />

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
              onToggle={handleToggleTask}
              onUpdateTitle={handleUpdateTitle}
              onDelete={handleDeleteTask}
            />
          )}
        </section>
      </main>
    </div>
  );
}
