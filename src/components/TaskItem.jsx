import { useState } from 'react';

export default function TaskItem({ task, onToggle, onUpdateTitle, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);

  const commitEdit = () => {
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== task.title) {
      onUpdateTitle(task.id, trimmed);
    } else {
      setDraftTitle(task.title);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter') {
      commitEdit();
    } else if (event.key === 'Escape') {
      setDraftTitle(task.title);
      setIsEditing(false);
    }
  };

  const priorityClass = `badge badge-${task.priority.toLowerCase()}`;

  return (
    <li className={`task-item ${task.completed ? 'completed' : ''}`}>
      <div className="task-main">
        <input
          type="checkbox"
          className="checkbox"
          checked={task.completed}
          onChange={() => onToggle(task.id)}
          aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
        />

        <div className="task-content">
          {isEditing ? (
            <input
              type="text"
              className="input edit-input"
              value={draftTitle}
              onChange={(event) => setDraftTitle(event.target.value)}
              onBlur={commitEdit}
              onKeyDown={handleKeyDown}
              autoFocus
              aria-label="Edit task title"
            />
          ) : (
            <span className="task-title">{task.title}</span>
          )}

          <div className="task-meta">
            <span className="badge badge-category">{task.category}</span>
            <span className={priorityClass}>{task.priority}</span>
          </div>
        </div>
      </div>

      <div className="task-actions">
        {!isEditing && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setDraftTitle(task.title);
              setIsEditing(true);
            }}
          >
            Edit
          </button>
        )}
        <button
          type="button"
          className="btn btn-danger-ghost"
          onClick={() => onDelete(task.id)}
        >
          Delete
        </button>
      </div>
    </li>
  );
}
