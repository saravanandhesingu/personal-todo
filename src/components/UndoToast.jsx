export default function UndoToast({ message, onUndo, onDismiss }) {
  if (!message) return null;

  return (
    <div className="undo-toast" role="status" aria-live="polite">
      <span>{message}</span>
      <div className="undo-toast-actions">
        <button type="button" className="btn btn-compact btn-primary" onClick={onUndo}>
          Undo
        </button>
        <button
          type="button"
          className="btn btn-compact btn-ghost"
          onClick={onDismiss}
          aria-label="Dismiss notification"
        >
          ×
        </button>
      </div>
    </div>
  );
}
