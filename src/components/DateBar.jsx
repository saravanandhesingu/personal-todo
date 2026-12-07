import DatePicker from './DatePicker.jsx';
import {
  formatDateLabel,
  formatShortDate,
  getLocalDateKey,
  shiftDateKey,
} from '../utils/dateUtils.js';

function getRelativeBadge(dateKey, todayKey) {
  if (dateKey === todayKey) return 'Today';
  if (dateKey === shiftDateKey(todayKey, 1)) return 'Tomorrow';
  if (dateKey === shiftDateKey(todayKey, -1)) return 'Yesterday';
  return null;
}

export default function DateBar({
  selectedDate,
  showAllDates,
  onSelectDate,
  onToggleAllDates,
  onRolloverToTomorrow,
  completedOnDateCount,
  pendingOnDateCount,
  rolledToTomorrowCount,
}) {
  const todayKey = getLocalDateKey();
  const tomorrowKey = shiftDateKey(selectedDate, 1);
  const relativeLabel = getRelativeBadge(selectedDate, todayKey);

  return (
    <section className="card date-bar" aria-label="Date navigation and rollover summary">
      <div className="date-bar-top">
        <div className="date-title-row">
          <h2>
            {showAllDates ? 'All Dates' : formatDateLabel(selectedDate)}
          </h2>
          {!showAllDates && relativeLabel && (
            <span className="badge badge-category">{relativeLabel}</span>
          )}
        </div>

        <div className="date-controls">
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => {
              onToggleAllDates(false);
              onSelectDate(shiftDateKey(selectedDate, -1));
            }}
          >
            Prev
          </button>
          <button
            type="button"
            className={`btn btn-compact ${!showAllDates && selectedDate === todayKey ? 'btn-primary' : ''}`}
            onClick={() => {
              onToggleAllDates(false);
              onSelectDate(todayKey);
            }}
          >
            Today
          </button>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => {
              onToggleAllDates(false);
              onSelectDate(shiftDateKey(selectedDate, 1));
            }}
          >
            Tomorrow
          </button>
          <DatePicker
            value={selectedDate}
            onChange={(nextDate) => {
              onToggleAllDates(false);
              onSelectDate(nextDate);
            }}
            ariaLabel="Choose start date"
            align="right"
          />
          <button
            type="button"
            className={`btn btn-compact ${showAllDates ? 'btn-primary' : ''}`}
            onClick={() => onToggleAllDates(!showAllDates)}
          >
            All Dates
          </button>
        </div>
      </div>

      {!showAllDates && (
        <div className="date-bar-bottom">
          <p className="date-summary">
            Completed on {formatShortDate(selectedDate)}:{' '}
            <strong>{completedOnDateCount}</strong>
            {' • '}
            Pending: <strong>{pendingOnDateCount}</strong>
            {' • '}
            Rolled over to {formatShortDate(tomorrowKey)}:{' '}
            {rolledToTomorrowCount > 0 ? (
              <button
                type="button"
                className="link-inline-btn"
                onClick={() => {
                  onToggleAllDates(false);
                  onSelectDate(tomorrowKey);
                }}
                title={`View tasks rolled over to ${formatShortDate(tomorrowKey)}`}
              >
                <strong>{rolledToTomorrowCount}</strong> (View)
              </button>
            ) : (
              <strong>{rolledToTomorrowCount}</strong>
            )}
          </p>

          <button
            type="button"
            className="btn btn-compact"
            disabled={pendingOnDateCount === 0}
            onClick={onRolloverToTomorrow}
          >
            Roll Over Unfinished to {formatShortDate(tomorrowKey)} ({pendingOnDateCount})
          </button>
        </div>
      )}
    </section>
  );
}
