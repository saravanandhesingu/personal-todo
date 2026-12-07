import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  formatShortDate,
  getLocalDateKey,
  isValidDateKey,
  shiftDateKey,
} from '../utils/dateUtils.js';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const POPOVER_WIDTH = 278;
const VIEWPORT_PADDING = 12;

function parseDateParts(dateKey) {
  const safeKey = isValidDateKey(dateKey) ? dateKey : getLocalDateKey();
  const [year, month, day] = safeKey.split('-').map(Number);
  return { year, month: month - 1, day };
}

function buildCalendarDays(viewYear, viewMonth) {
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const cells = [];

  for (let i = startWeekday - 1; i >= 0; i -= 1) {
    const dayNum = daysInPrevMonth - i;
    const dateKey = getLocalDateKey(new Date(viewYear, viewMonth - 1, dayNum));
    cells.push({ dateKey, day: dayNum, inCurrentMonth: false });
  }

  for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
    const dateKey = getLocalDateKey(new Date(viewYear, viewMonth, dayNum));
    cells.push({ dateKey, day: dayNum, inCurrentMonth: true });
  }

  const remainder = cells.length % 7;
  const trailingCount = remainder === 0 ? 0 : 7 - remainder;
  for (let dayNum = 1; dayNum <= trailingCount; dayNum += 1) {
    const dateKey = getLocalDateKey(new Date(viewYear, viewMonth + 1, dayNum));
    cells.push({ dateKey, day: dayNum, inCurrentMonth: false });
  }

  return cells;
}

export default function DatePicker({ value, onChange, ariaLabel = 'Choose date', align = 'left' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [shiftX, setShiftX] = useState(0);
  const initialParts = parseDateParts(value);
  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);
  const containerRef = useRef(null);

  const todayKey = getLocalDateKey();
  const tomorrowKey = shiftDateKey(todayKey, 1);

  useEffect(() => {
    const parts = parseDateParts(value);
    setViewYear(parts.year);
    setViewMonth(parts.month);
  }, [value]);

  useLayoutEffect(() => {
    if (!isOpen || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const desiredLeft = align === 'right' ? rect.right - POPOVER_WIDTH : rect.left;
    const maxLeft = Math.max(VIEWPORT_PADDING, window.innerWidth - POPOVER_WIDTH - VIEWPORT_PADDING);
    const clampedLeft = Math.min(Math.max(desiredLeft, VIEWPORT_PADDING), maxLeft);
    setShiftX(clampedLeft - rect.left);
  }, [isOpen, align]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const calendarCells = useMemo(
    () => buildCalendarDays(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const monthTitle = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth]
  );

  const stepMonth = (delta) => {
    const shifted = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(shifted.getFullYear());
    setViewMonth(shifted.getMonth());
  };

  const selectDate = (dateKey) => {
    onChange(dateKey);
    setIsOpen(false);
  };

  return (
    <div className="date-picker" ref={containerRef}>
      <button
        type="button"
        className={`date-trigger ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        <svg
          className="date-trigger-icon"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <rect x="3" y="4.5" width="14" height="12.5" rx="2.5" />
          <path d="M3 8.5h14M6.5 2.75v3M13.5 2.75v3" strokeLinecap="round" />
        </svg>
        <span>{formatShortDate(value) || value}</span>
      </button>

      {isOpen && (
        <div
          className="calendar-popover"
          style={{ left: `${shiftX}px` }}
          role="dialog"
          aria-label="Calendar"
        >
          <div className="calendar-header">
            <button
              type="button"
              className="calendar-nav-btn"
              onClick={() => stepMonth(-1)}
              aria-label="Previous month"
            >
              ‹
            </button>
            <span className="calendar-month-label">{monthTitle}</span>
            <button
              type="button"
              className="calendar-nav-btn"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
            >
              ›
            </button>
          </div>

          <div className="calendar-weekdays" aria-hidden="true">
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div className="calendar-grid">
            {calendarCells.map((cell) => {
              const isSelected = cell.dateKey === value;
              const isToday = cell.dateKey === todayKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => selectDate(cell.dateKey)}
                  className={[
                    'calendar-day',
                    !cell.inCurrentMonth ? 'muted' : '',
                    isToday ? 'today' : '',
                    isSelected ? 'selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={cell.dateKey}
                  aria-pressed={isSelected}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="calendar-footer">
            <button
              type="button"
              className="calendar-quick-btn"
              onClick={() => selectDate(todayKey)}
            >
              Today
            </button>
            <button
              type="button"
              className="calendar-quick-btn"
              onClick={() => selectDate(tomorrowKey)}
            >
              Tomorrow
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
