export default function RecurringDeleteModal({
  pendingDelete,
  onDeleteSingle,
  onDeleteSeries,
  onCancel,
}) {
  if (!pendingDelete?.task) return null;

  const { task, seriesCount } = pendingDelete;
  const label = task.taskNumber ? `#${task.taskNumber} · ${task.title}` : task.title;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div
        className="card modal-card modal-card-sm"
        role="dialog"
        aria-modal="true"
        aria-label="Delete recurring task"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>Delete Recurring Task</h2>
            <p>
              <strong>{label}</strong> repeats ({task.recurrence}).
            </p>
          </div>
        </div>

        <p className="recurring-delete-copy">
          Do you want to delete only this event, or all recurring events in this series?
        </p>

        <div className="recurring-delete-actions">
          <button type="button" className="btn" onClick={onDeleteSingle}>
            Only this event
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onDeleteSeries}
          >
            All recurring events ({seriesCount})
          </button>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
