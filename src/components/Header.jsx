export default function Header({ theme, onToggleTheme, onResetSample }) {
  return (
    <header className="card header">
      <div className="brand">
        <div className="brand-icon" aria-hidden="true">
          ST
        </div>
        <div>
          <h1>Saravanan Tasks</h1>
          <p>A personal todo list</p>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="btn"
          onClick={onResetSample}
          title="Restore starter tasks"
        >
          Reset Sample
        </button>
        <button
          type="button"
          className="btn"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </button>
      </div>
    </header>
  );
}
