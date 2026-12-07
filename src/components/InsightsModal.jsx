import { useMemo } from 'react';
import {
  formatDuration,
  formatShortDate,
  getLocalDateKey,
  shiftDateKey,
} from '../utils/dateUtils.js';
import { getMilestoneInfo } from '../utils/milestoneUtils.js';

function computeStreaks(tasks, todayKey) {
  const completedDates = new Set(
    tasks
      .filter((task) => task.completed && task.completedDate)
      .map((task) => task.completedDate)
  );

  let currentStreak = 0;
  let cursor = completedDates.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  while (completedDates.has(cursor)) {
    currentStreak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  const sortedDates = [...completedDates].sort();
  let bestStreak = 0;
  let run = 0;
  let prev = null;
  for (const dateKey of sortedDates) {
    if (prev && shiftDateKey(prev, 1) === dateKey) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prev = dateKey;
  }

  return { currentStreak, bestStreak };
}

export default function InsightsModal({
  isOpen,
  onClose,
  tasks,
  totalCompletedCount = 0,
}) {
  const todayKey = getLocalDateKey();
  const milestone = getMilestoneInfo(totalCompletedCount);

  const stats = useMemo(() => {
    const { currentStreak, bestStreak } = computeStreaks(tasks, todayKey);
    const totalTimeSeconds = tasks.reduce(
      (sum, task) => sum + (task.timeSpentSeconds || 0),
      0
    );
    const totalCompleted = tasks.filter((task) => task.completed).length;

    const days = [];
    for (let offset = -6; offset <= 0; offset += 1) {
      const dateKey = shiftDateKey(todayKey, offset);
      const completedCount = tasks.filter(
        (task) => task.completed && task.completedDate === dateKey
      ).length;
      const rolledInCount = tasks.filter(
        (task) => task.startDate === dateKey && (task.rolledOverCount || 0) > 0
      ).length;
      days.push({
        dateKey,
        label: formatShortDate(dateKey),
        completedCount,
        rolledInCount,
      });
    }

    const maxBar = Math.max(
      1,
      ...days.map((d) => Math.max(d.completedCount, d.rolledInCount))
    );

    return {
      currentStreak,
      bestStreak,
      totalTimeSeconds,
      totalCompleted,
      days,
      maxBar,
    };
  }, [tasks, todayKey]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="card modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Productivity insights"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>Productivity Insights</h2>
            <p>Streaks, focus time, and 7-day completion activity</p>
          </div>
          <button type="button" className="btn btn-compact" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="insights-kpis">
          <div className="stat-card">
            <div className="stat-row">
              <span className="stat-label">Total Completed</span>
              <span className="stat-value">{milestone.totalCompleted}</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-row">
              <span className="stat-label">Current Streak</span>
              <span className="stat-value">{stats.currentStreak}d</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-row">
              <span className="stat-label">Best Streak</span>
              <span className="stat-value">{stats.bestStreak}d</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-row">
              <span className="stat-label">Focus Time</span>
              <span className="stat-value">{formatDuration(stats.totalTimeSeconds)}</span>
            </div>
          </div>
        </div>

        <div className="milestone-pills" aria-label="Unlocked milestones">
          {milestone.visibleMilestones.map((target) => {
            const isUnlocked = milestone.totalCompleted >= target;
            return (
              <span
                key={target}
                className={`milestone-pill ${isUnlocked ? 'unlocked' : ''}`}
              >
                {isUnlocked ? `★ ${target} Done` : `Goal: ${target}`}
              </span>
            );
          })}
        </div>

        <div className="insights-chart-box">
          <div className="insights-chart-legend">
            <span>Last 7 Days</span>
            <div className="legend-items">
              <span className="legend-dot completed">Completed</span>
              <span className="legend-dot rolled">Rolled In</span>
            </div>
          </div>

          <svg
            className="insights-svg"
            viewBox="0 0 420 150"
            role="img"
            aria-label="7-day completed vs rolled over bar chart"
          >
            {stats.days.map((day, index) => {
              const groupX = index * 58 + 18;
              const completedHeight = Math.round((day.completedCount / stats.maxBar) * 92);
              const rolledHeight = Math.round((day.rolledInCount / stats.maxBar) * 92);
              return (
                <g key={day.dateKey}>
                  <rect
                    x={groupX}
                    y={110 - completedHeight}
                    width="14"
                    height={Math.max(completedHeight, 2)}
                    rx="4"
                    fill="var(--success)"
                  />
                  <rect
                    x={groupX + 18}
                    y={110 - rolledHeight}
                    width="14"
                    height={Math.max(rolledHeight, 2)}
                    rx="4"
                    fill="var(--warning)"
                  />
                  <text
                    x={groupX + 16}
                    y="132"
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--text-muted)"
                  >
                    {day.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
