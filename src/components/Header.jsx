export default function Header({
  theme,
  onToggleTheme,
  stickyMode,
  onToggleStickyMode,
  remindersEnabled,
  onToggleReminders,
  onOpenInsights,
  onOpenBackup,
  onOpenShortcuts,
}) {
  return (
    <header className="card header">
      <div className="brand">
        <div className="brand-icon" aria-hidden="true">
          <svg
            className="brand-icon-svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M13.5 3.5H7.2A2.2 2.2 0 0 0 5 5.7v12.6a2.2 2.2 0 0 0 2.2 2.2h8.6a2.2 2.2 0 0 0 2.2-2.2V11" />
            <path d="M8.2 8.2h3.6" />
            <path d="M8.2 12.4c.9-.9 1.7.9 2.6 0 .8-.8 1.5.7 2.2.2" />
            <path d="M8.2 16.2h3.2" />
            <path
              d="M19.6 4.4a1.55 1.55 0 0 1 0 2.2l-5.5 5.5-2.6.5.5-2.6 5.5-5.5a1.55 1.55 0 0 1 2.1-.1Z"
              fill="rgba(255,255,255,0.18)"
            />
          </svg>
        </div>
        <div>
          <h1>Saravanan Tasks</h1>
          <p>A personal todo list</p>
        </div>
      </div>

      <div className="header-actions">
        <button type="button" className="btn btn-compact" onClick={onOpenInsights}>
          Insights
        </button>
        <button type="button" className="btn btn-compact" onClick={onOpenBackup}>
          Categories & Backup
        </button>
        <button
          type="button"
          className={`btn btn-compact ${remindersEnabled ? 'btn-primary' : ''}`}
          onClick={onToggleReminders}
          aria-pressed={remindersEnabled}
          title="Toggle browser reminders for due times"
        >
          {remindersEnabled ? 'Alerts On' : 'Alerts'}
        </button>
        <button
          type="button"
          className={`btn btn-compact ${stickyMode ? 'btn-primary' : ''}`}
          onClick={onToggleStickyMode}
          aria-pressed={stickyMode}
        >
          {stickyMode ? 'List View' : 'Sticky Notes'}
        </button>
        <button
          type="button"
          className="btn btn-compact"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </button>
        <button
          type="button"
          className="btn btn-compact"
          onClick={onOpenShortcuts}
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
        >
          ?
        </button>
      </div>
    </header>
  );
}
