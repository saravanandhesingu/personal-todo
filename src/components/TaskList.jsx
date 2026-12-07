import { useState } from 'react';
import TaskItem from './TaskItem.jsx';

export default function TaskList({
  tasks,
  allTasks,
  stickyMode = false,
  canReorder = false,
  activeTimerTaskId = null,
  activeTimerElapsed = 0,
  highlightedTaskId = null,
  onToggle,
  onSetStatus,
  onTogglePin,
  onToggleTimer,
  onChangeNoteColor,
  onUpdateTask,
  onUpdateSubtasks,
  onLinkTask,
  onUnlinkTask,
  onJumpToTask,
  onRolloverSingle,
  onReorderTasks,
  onDelete,
}) {
  const [draggedId, setDraggedId] = useState(null);

  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <h3>No matching tasks</h3>
        <p>Add a task above, switch dates, or adjust your filter criteria.</p>
      </div>
    );
  }

  const handleDrop = (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }

    const visibleIds = tasks.map((item) => item.id);
    const fromIndex = visibleIds.indexOf(draggedId);
    const toIndex = visibleIds.indexOf(targetId);
    if (fromIndex === -1 || toIndex === -1) {
      setDraggedId(null);
      return;
    }

    const reorderedVisible = [...visibleIds];
    const [moved] = reorderedVisible.splice(fromIndex, 1);
    reorderedVisible.splice(toIndex, 0, moved);

    const visibleSet = new Set(visibleIds);
    let cursor = 0;
    const nextAllIds = allTasks.map((item) => {
      if (!visibleSet.has(item.id)) return item.id;
      const replacement = reorderedVisible[cursor];
      cursor += 1;
      return replacement;
    });

    setDraggedId(null);
    onReorderTasks(nextAllIds);
  };

  return (
    <ul className={`task-list ${stickyMode ? 'sticky-grid' : ''}`}>
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          allTasks={allTasks}
          stickyMode={stickyMode}
          canReorder={canReorder}
          isDragging={draggedId === task.id}
          isTimerRunning={activeTimerTaskId === task.id}
          activeTimerElapsed={activeTimerTaskId === task.id ? activeTimerElapsed : 0}
          isHighlighted={highlightedTaskId === task.id}
          onDragStart={() => setDraggedId(task.id)}
          onDragEnd={() => setDraggedId(null)}
          onDropOnItem={() => handleDrop(task.id)}
          onToggle={onToggle}
          onSetStatus={onSetStatus}
          onTogglePin={onTogglePin}
          onToggleTimer={onToggleTimer}
          onChangeNoteColor={onChangeNoteColor}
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
