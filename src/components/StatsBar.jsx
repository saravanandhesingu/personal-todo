import { formatShortDate } from '../utils/dateUtils.js';

export default function StatsBar({
  tasksForView,
  selectedDate,
  showAllDates,
  completedOnDateCount,
  rolledToTomorrowCount,
}) {
  const total = tasksForView.length;
  const completed = showAllDates
    ? tasksForView.filter((task) => task.completed).length
    : completedOnDateCount;
  const rolledInCount = tasksForView.filter(
    (task) => (task.rolledOverCount || 0) > 0
  ).length;
  const rate = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <section className="stats-grid" aria-label="Task summary">
      <div className="stat-card">
        <div className="stat-row">
          <span className="stat-label">
            {showAllDates ? 'Total Tasks' : `Tasks (${formatShortDate(selectedDate)})`}
          </span>
          <span className="stat-value">{total}</span>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-row">
          <span className="stat-label">
            {showAllDates ? 'Completed' : `Completed (${formatShortDate(selectedDate)})`}
          </span>
          <span className="stat-value">{completed}</span>
        </div>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${rate}%` }} />
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-row">
          <span className="stat-label">Rolled Over In</span>
          <span className="stat-value">{rolledInCount}</span>
        </div>
      </div>

      <div className="stat-card">
        <div className="stat-row">
          <span className="stat-label">Rolled to Tomorrow</span>
          <span className="stat-value">{rolledToTomorrowCount}</span>
        </div>
      </div>
    </section>
  );
}
