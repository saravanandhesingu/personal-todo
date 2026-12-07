import { useEffect, useState } from 'react';
import CategoryPills from './CategoryPills.jsx';
import DatePicker from './DatePicker.jsx';
import { PRIORITIES, RECURRENCE_OPTIONS } from '../data/initialTasks.js';

export default function TaskForm({
  selectedDate,
  categories,
  titleInputRef,
  onAddTask,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(categories[0] || 'Work');
  const [priority, setPriority] = useState('Medium');
  const [startDate, setStartDate] = useState(selectedDate);
  const [recurrence, setRecurrence] = useState('none');
  const [reminderTime, setReminderTime] = useState('');

  useEffect(() => {
    setStartDate(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    if (categories.length > 0 && !categories.includes(category)) {
      setCategory(categories[0]);
    }
  }, [categories, category]);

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
      recurrence,
      reminderTime: reminderTime || null,
    });
    setTitle('');
    setDescription('');
    setRecurrence('none');
    setReminderTime('');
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
            ref={titleInputRef}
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
          <div className="task-form-dates-row">
            <div className="date-field">
              <span className="date-field-label">Start Date</span>
              <DatePicker
                value={startDate}
                onChange={setStartDate}
                ariaLabel="Start date"
              />
            </div>

            <label className="date-field">
              <span className="date-field-label">Time</span>
              <input
                type="time"
                className="input time-input"
                value={reminderTime}
                onChange={(event) => setReminderTime(event.target.value)}
                aria-label="Reminder time"
              />
            </label>
          </div>

          <CategoryPills
            label="Category"
            options={categories}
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

            <select
              className="select"
              value={recurrence}
              onChange={(event) => setRecurrence(event.target.value)}
              aria-label="Task repeat"
            >
              {RECURRENCE_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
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
