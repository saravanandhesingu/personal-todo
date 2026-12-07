import { useState } from 'react';
import { CATEGORIES, PRIORITIES } from '../data/initialTasks.js';

export default function TaskForm({ onAddTask }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [priority, setPriority] = useState('Medium');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    onAddTask({ title: trimmed, category, priority });
    setTitle('');
  };

  return (
    <form className="card task-form" onSubmit={handleSubmit}>
      <input
        type="text"
        className="input"
        placeholder="Add a new task..."
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        aria-label="Task title"
      />

      <select
        className="select"
        value={category}
        onChange={(event) => setCategory(event.target.value)}
        aria-label="Task category"
      >
        {CATEGORIES.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>

      <select
        className="select"
        value={priority}
        onChange={(event) => setPriority(event.target.value)}
        aria-label="Task priority"
      >
        {PRIORITIES.map((item) => (
          <option key={item} value={item}>
            {item} Priority
          </option>
        ))}
      </select>

      <button type="submit" className="btn btn-primary">
        Add Task
      </button>
    </form>
  );
}
