export default function StatsBar({ tasks }) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const active = total - completed;
  const rate = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <section className="stats-grid" aria-label="Task summary">
      <div className="stat-card">
        <div className="stat-label">Total</div>
        <div className="stat-value">{total}</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Active</div>
        <div className="stat-value">{active}</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Completed</div>
        <div className="stat-value">{completed}</div>
      </div>

      <div className="stat-card">
        <div className="stat-label">Progress</div>
        <div className="stat-value">{rate}%</div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${rate}%` }} />
        </div>
      </div>
    </section>
  );
}
