import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks, onToggle, onUpdateTitle, onDelete }) {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <h3>No matching tasks</h3>
        <p>Add a task above or adjust your search and filter criteria.</p>
      </div>
    );
  }

  return (
    <ul className="task-list">
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          onToggle={onToggle}
          onUpdateTitle={onUpdateTitle}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
