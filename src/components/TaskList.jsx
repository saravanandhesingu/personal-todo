import TaskItem from './TaskItem.jsx';

export default function TaskList({
  tasks,
  allTasks,
  stickyMode = false,
  highlightedTaskId = null,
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
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <h3>No matching tasks</h3>
        <p>Add a task above, switch dates, or adjust your filter criteria.</p>
      </div>
    );
  }

  return (
    <ul className={`task-list ${stickyMode ? 'sticky-grid' : ''}`}>
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          allTasks={allTasks}
          stickyMode={stickyMode}
          isHighlighted={highlightedTaskId === task.id}
          onToggle={onToggle}
          onTogglePin={onTogglePin}
          onUpdateTask={onUpdateTask}
          onUpdateSubtasks={onUpdateSubtasks}
          onLinkTask={onLinkTask}
          onUnlinkTask={onUnlinkTask}
          onJumpToTask={onJumpToTask}
          onRolloverSingle={onRolloverSingle}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
