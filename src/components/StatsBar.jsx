import { formatShortDate } from '../utils/dateUtils.js';
import { getMilestoneInfo } from '../utils/milestoneUtils.js';

export default function StatsBar({
  tasksForView,
  selectedDate,
  showAllDates,
  completedOnDateCount,
  rolledToTomorrowCount,
  totalCompletedCount,
}) {
  const total = tasksForView.length;
  const completed = showAllDates
    ? tasksForView.filter((task) => task.completed).length
    : completedOnDateCount;
  const rolledInCount = tasksForView.filter(
    (task) => (task.rolledOverCount || 0) > 0
  ).length;
  const rate = total === 0 ? 0 : Math.round((completed / total) * 100);

  const milestone = getMilestoneInfo(totalCompletedCount);

  return (
    <section className="stats-section" aria-label="Task summary and milestones">
      <div className="stats-grid">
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
      </div>

      <div className="card milestone-strip">
        <div className="milestone-top">
          <div className="milestone-summary">
            <span className="milestone-title">Total Todos Completed:</span>
            <strong className="milestone-count">{milestone.totalCompleted}</strong>
            <span className="milestone-next">
              Next milestone: <strong>{milestone.nextMilestone}</strong> (
              {milestone.remainingToNext} to go)
            </span>
          </div>

          <div className="milestone-pills" aria-label="Completion milestones">
            {milestone.visibleMilestones.map((target) => {
              const isUnlocked = milestone.totalCompleted >= target;
              const isNext = target === milestone.nextMilestone;
              return (
                <span
                  key={target}
                  className={[
                    'milestone-pill',
                    isUnlocked ? 'unlocked' : '',
                    isNext ? 'next' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {isUnlocked ? `★ ${target}` : target}
                </span>
              );
            })}
          </div>
        </div>

        <div
          className="progress-track"
          role="progressbar"
          aria-label="Progress to next completion milestone"
          aria-valuemin={0}
          aria-valuemax={milestone.nextMilestone}
          aria-valuenow={milestone.totalCompleted}
        >
          <div
            className="progress-fill milestone-fill"
            style={{ width: `${milestone.progressPercent}%` }}
          />
        </div>
      </div>
    </section>
  );
}
