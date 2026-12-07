import { useState } from 'react';
import FireworksBurst from './FireworksBurst.jsx';
import SubtaskItem from './SubtaskItem.jsx';
import { useCelebrationBurst } from '../hooks/useCelebrationBurst.js';
import { formatShortDate } from '../utils/dateUtils.js';

export default function TaskItem({
  task,
  allTasks,
  stickyMode = false,
  isHighlighted = false,
  onToggle,
  onTogglePin,
  onUpdateTask,
  onUpdateSubtasks,
  onLinkTask,
  onUnlinkTask,
  onJumpToTask,
  onRolloverSingle,
  onDelete,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);
  const [draftDescription, setDraftDescription] = useState(task.description || '');
  const [showConnections, setShowConnections] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [selectedLinkId, setSelectedLinkId] = useState('');

  const subtasks = task.subtasks || [];
  const linkedTaskIds = task.linkedTaskIds || [];
  const completedSubtasks = subtasks.filter((sub) => sub.completed).length;
  const subtaskPercent =
    subtasks.length === 0
      ? 0
      : Math.round((completedSubtasks / subtasks.length) * 100);
  const allSubtasksDone = subtasks.length > 0 && subtaskPercent === 100;
  const hasIncompleteSubtasks = subtasks.length > 0 && !allSubtasksDone;
  const isPartiallyDone =
    hasIncompleteSubtasks && (completedSubtasks > 0 || task.completed);
  const isFullyDone = task.completed && !hasIncompleteSubtasks;
  const { burstKey, isCelebrating } = useCelebrationBurst(isFullyDone);

  const taskLookup = new Map(allTasks.map((item) => [item.id, item]));
  const linkedTasks = linkedTaskIds
    .map((id) => taskLookup.get(id))
    .filter(Boolean);
  const availableToLink = allTasks.filter(
    (item) => item.id !== task.id && !linkedTaskIds.includes(item.id)
  );

  const commitEdit = () => {
    const trimmedTitle = draftTitle.trim();
    const trimmedDescription = draftDescription.trim();
    if (!trimmedTitle) {
      setDraftTitle(task.title);
      setDraftDescription(task.description || '');
      setIsEditing(false);
      return;
    }

    if (
      trimmedTitle !== task.title ||
      trimmedDescription !== (task.description || '')
    ) {
      onUpdateTask(task.id, {
        title: trimmedTitle,
        description: trimmedDescription,
      });
    }
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setDraftTitle(task.title);
    setDraftDescription(task.description || '');
    setIsEditing(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      cancelEdit();
    } else if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
      event.preventDefault();
      commitEdit();
    }
  };

  const handleAddSubtask = (event) => {
    event.preventDefault();
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    const nextSubtasks = [
      ...subtasks,
      {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: trimmed,
        completed: false,
      },
    ];
    onUpdateSubtasks(task.id, nextSubtasks);
    setNewSubtaskTitle('');
  };

  const handleToggleSubtask = (subId) => {
    const nextSubtasks = subtasks.map((sub) =>
      sub.id === subId ? { ...sub, completed: !sub.completed } : sub
    );
    onUpdateSubtasks(task.id, nextSubtasks);
  };

  const handleDeleteSubtask = (subId) => {
    const nextSubtasks = subtasks.filter((sub) => sub.id !== subId);
    onUpdateSubtasks(task.id, nextSubtasks);
  };

  const handleConnectTask = () => {
    const targetId = selectedLinkId || availableToLink[0]?.id;
    if (!targetId) return;
    onLinkTask(task.id, targetId);
    setSelectedLinkId('');
  };

  const priorityClass = `badge badge-${task.priority.toLowerCase()}`;
  const categoryTone = `note-tone-${task.category.toLowerCase()}`;
  const itemClasses = [
    'task-item',
    stickyMode ? `sticky-note ${categoryTone}` : '',
    task.pinned ? 'pinned' : '',
    isFullyDone ? 'completed' : '',
    isPartiallyDone ? 'partial' : '',
    isHighlighted ? 'highlighted' : '',
    isCelebrating ? 'celebrating' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const connectionsCount = subtasks.length + linkedTasks.length;

  return (
    <li id={`task-card-${task.id}`} className={itemClasses}>
      {isCelebrating && <FireworksBurst key={burstKey} />}
      <div className="task-card-body">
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
              <div className="edit-fields" onKeyDown={handleKeyDown}>
                <input
                  type="text"
                  className="input edit-input"
                  value={draftTitle}
                  onChange={(event) => setDraftTitle(event.target.value)}
                  autoFocus
                  aria-label="Edit task heading"
                />
                <textarea
                  rows={2}
                  className="input edit-textarea"
                  placeholder="Description (optional)..."
                  value={draftDescription}
                  onChange={(event) => setDraftDescription(event.target.value)}
                  aria-label="Edit task description"
                />
              </div>
            ) : (
              <>
                <div className="task-title-row">
                  {task.taskNumber && (
                    <span className="badge badge-id" title={`Task ID #${task.taskNumber}`}>
                      #{task.taskNumber}
                    </span>
                  )}
                  <span className="task-title">{task.title}</span>
                  {isFullyDone && (
                    <span className="badge badge-done">✓ Done</span>
                  )}
                  {isPartiallyDone && (
                    <span className="badge badge-partial">Partially Done</span>
                  )}
                  {task.pinned && (
                    <span className="badge badge-pinned">Pinned</span>
                  )}
                </div>
                {task.description && (
                  <p className="task-description">{task.description}</p>
                )}
              </>
            )}

            <div className="task-meta">
              <span className="badge badge-category">{task.category}</span>
              <span className={priorityClass}>{task.priority}</span>
              {task.startDate && (
                <span className="badge badge-date">
                  Start Date: {formatShortDate(task.startDate)}
                </span>
              )}
              {task.completed && task.completedDate && (
                <span className="badge badge-low">
                  Completed: {formatShortDate(task.completedDate)}
                </span>
              )}
              {(task.rolledOverCount || 0) > 0 && (
                <span className="badge badge-rollover">
                  Rolled over{task.rolledOverFrom ? ` from ${formatShortDate(task.rolledOverFrom)}` : ''} ({task.rolledOverCount}x)
                </span>
              )}
              {subtasks.length > 0 && (
                <span className={`badge ${allSubtasksDone ? 'badge-low' : 'badge-subtasks'}`}>
                  Subtasks: {completedSubtasks}/{subtasks.length} ({subtaskPercent}%)
                </span>
              )}
              {linkedTasks.length > 0 && (
                <span className="badge badge-links">
                  Linked: {linkedTasks.length}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="task-actions">
          {isEditing ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={commitEdit}
              >
                Save
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={cancelEdit}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`btn btn-ghost ${showConnections ? 'active-pill-btn' : ''}`}
                onClick={() => setShowConnections((prev) => !prev)}
                aria-expanded={showConnections}
              >
                {connectionsCount > 0 ? `Subtasks & Links (${connectionsCount})` : '+ Subtask / Link'}
              </button>
              <button
                type="button"
                className={`btn btn-ghost pin-btn ${task.pinned ? 'active' : ''}`}
                onClick={() => onTogglePin(task.id)}
                aria-pressed={Boolean(task.pinned)}
                title={task.pinned ? 'Unpin note' : 'Pin as sticky note'}
              >
                {task.pinned ? 'Unpin' : 'Pin'}
              </button>
              {!task.completed && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => onRolloverSingle(task.id)}
                  title="Move this task to the next day"
                >
                  → Tomorrow
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setDraftTitle(task.title);
                  setDraftDescription(task.description || '');
                  setIsEditing(true);
                }}
              >
                Edit
              </button>
              <button
                type="button"
                className="btn btn-danger-ghost"
                onClick={() => onDelete(task.id)}
              >
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {(subtasks.length > 0 || linkedTasks.length > 0 || showConnections) && (
        <div className="task-connections">
          {subtasks.length > 0 && (
            <div className={`subtask-progress-wrap ${allSubtasksDone ? 'complete' : ''}`}>
              <div className="subtask-progress-header">
                <span className="subtask-progress-label">
                  {allSubtasksDone
                    ? 'All subtasks completed'
                    : `${completedSubtasks} of ${subtasks.length} subtasks done`}
                </span>
                <div className="subtask-progress-right">
                  {allSubtasksDone && !task.completed && (
                    <button
                      type="button"
                      className="btn-complete-parent"
                      onClick={() => onToggle(task.id)}
                    >
                      Complete Main Task
                    </button>
                  )}
                  <span className="subtask-progress-pct">{subtaskPercent}%</span>
                </div>
              </div>
              <div
                className="subtask-progress-track"
                role="progressbar"
                aria-label="Subtasks completion"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={subtaskPercent}
              >
                <div
                  className="subtask-progress-fill"
                  style={{ width: `${subtaskPercent}%` }}
                />
              </div>
            </div>
          )}

          {subtasks.length > 0 && (
            <ul className="subtask-list" aria-label={`Subtasks for ${task.title}`}>
              {subtasks.map((sub) => (
                <SubtaskItem
                  key={sub.id}
                  subtask={sub}
                  onToggle={handleToggleSubtask}
                  onDelete={handleDeleteSubtask}
                />
              ))}
            </ul>
          )}

          {linkedTasks.length > 0 && (
            <div className="linked-tasks-row">
              <span className="connections-label">Linked:</span>
              <div className="linked-chips">
                {linkedTasks.map((linked) => (
                  <span
                    key={linked.id}
                    className={`linked-chip ${linked.completed ? 'completed' : ''}`}
                  >
                    <button
                      type="button"
                      className="linked-chip-jump"
                      onClick={() => onJumpToTask(linked.id)}
                      title={`Jump to "${linked.title}" (${formatShortDate(linked.startDate)})`}
                    >
                      <span aria-hidden="true">↔</span>
                      <span>
                        {linked.taskNumber ? `#${linked.taskNumber} · ` : ''}
                        {linked.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="linked-chip-remove"
                      onClick={() => onUnlinkTask(task.id, linked.id)}
                      aria-label={`Unlink "${linked.title}"`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {showConnections && (
            <div className="connections-controls">
              <form className="subtask-form" onSubmit={handleAddSubtask}>
                <input
                  type="text"
                  className="input subtask-input"
                  placeholder="Add a subtask..."
                  value={newSubtaskTitle}
                  onChange={(event) => setNewSubtaskTitle(event.target.value)}
                  aria-label="New subtask title"
                />
                <button type="submit" className="btn btn-compact btn-primary">
                  Add Subtask
                </button>
              </form>

              {availableToLink.length > 0 && (
                <div className="link-picker-row">
                  <select
                    className="select link-select"
                    value={selectedLinkId || availableToLink[0]?.id || ''}
                    onChange={(event) => setSelectedLinkId(event.target.value)}
                    aria-label="Choose task to link"
                  >
                    {availableToLink.map((candidate) => (
                      <option key={candidate.id} value={candidate.id}>
                        {candidate.taskNumber ? `#${candidate.taskNumber} · ` : ''}
                        {candidate.title} ({formatShortDate(candidate.startDate)})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-compact"
                    onClick={handleConnectTask}
                  >
                    Link Task
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}
