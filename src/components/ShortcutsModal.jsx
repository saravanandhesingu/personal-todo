const SHORTCUTS = [
  { key: 'N', action: 'Focus new task heading input' },
  { key: '/', action: 'Focus task search bar' },
  { key: 'S', action: 'Toggle Sticky Notes / List View' },
  { key: 'T', action: 'Jump to Today' },
  { key: '?', action: 'Show or close this shortcuts guide' },
  { key: 'Esc', action: 'Close open popovers or modals' },
];

export default function ShortcutsModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="card modal-card modal-card-sm"
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>Keyboard Shortcuts</h2>
            <p>Quick navigation when not typing in a field</p>
          </div>
          <button type="button" className="btn btn-compact" onClick={onClose}>
            Close
          </button>
        </div>

        <ul className="shortcuts-list">
          {SHORTCUTS.map((item) => (
            <li key={item.key} className="shortcut-row">
              <kbd className="kbd-key">{item.key}</kbd>
              <span>{item.action}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
