import { useEffect, useState } from 'react';
import CategoryPills from './CategoryPills.jsx';
import DatePicker from './DatePicker.jsx';
import { CATEGORIES, PRIORITIES } from '../data/initialTasks.js';

export default function TaskForm({ selectedDate, onAddTask }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [priority, setPriority] = useState('Medium');
  const [startDate, setStartDate] = useState(selectedDate);

  useEffect(() => {
    setStartDate(selectedDate);
  }, [selectedDate]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    onAddTask({
      title: trimmedTitle,
      description: description.trim(),
      category,
      priority,
      startDate,
    });
    setTitle('');
    setDescription('');
  };

  return (
    <form className="card task-form" onSubmit={handleSubmit}>
      <div className="task-form-header">
        <h2>Add a New Task</h2>
        <p>Give your task a heading and an optional description.</p>
      </div>

      <div className="task-form-body">
        <div className="task-form-fields">
          <input
            type="text"
            className="input task-title-input"
            placeholder="Task heading..."
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-label="Task heading"
          />

          <textarea
            rows={2}
            className="input task-description-input"
            placeholder="Description (optional)..."
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            aria-label="Task description"
          />
        </div>

        <div className="task-form-side">
          <div className="date-field">
            <span className="date-field-label">Start Date</span>
            <DatePicker
              value={startDate}
              onChange={setStartDate}
              ariaLabel="Start date"
            />
          </div>

          <CategoryPills
            label="Category"
            options={CATEGORIES}
            value={category}
            onChange={setCategory}
            ariaLabel="Task category"
          />

          <div className="task-form-actions">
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
          </div>
        </div>
      </div>
    </form>
  );
}
