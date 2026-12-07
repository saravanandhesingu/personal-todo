const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateKey(value) {
  return typeof value === 'string' && DATE_KEY_PATTERN.test(value);
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey, offsetDays) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const shifted = new Date(year, month - 1, day + offsetDays);
  return getLocalDateKey(shifted);
}

export function getNextRecurrenceDate(dateKey, recurrence) {
  if (!isValidDateKey(dateKey)) return getLocalDateKey();
  const [year, month, day] = dateKey.split('-').map(Number);

  if (recurrence === 'daily') {
    return shiftDateKey(dateKey, 1);
  }
  if (recurrence === 'weekdays') {
    let next = new Date(year, month - 1, day + 1);
    while (next.getDay() === 0 || next.getDay() === 6) {
      next = new Date(next.getFullYear(), next.getMonth(), next.getDate() + 1);
    }
    return getLocalDateKey(next);
  }
  if (recurrence === 'weekly') {
    return shiftDateKey(dateKey, 7);
  }
  if (recurrence === 'monthly') {
    const targetMonthIndex = month; // JS 0-based next month = month
    const lastDayOfNextMonth = new Date(year, targetMonthIndex + 1, 0).getDate();
    const clampedDay = Math.min(day, lastDayOfNextMonth);
    return getLocalDateKey(new Date(year, targetMonthIndex, clampedDay));
  }
  return dateKey;
}

export function formatDateLabel(dateKey) {
  if (!isValidDateKey(dateKey)) return '';
  const [year, month, day] = dateKey.split('-').map(Number);
  const localDate = new Date(year, month - 1, day);
  return localDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateKey) {
  if (!isValidDateKey(dateKey)) return '';
  const [year, month, day] = dateKey.split('-').map(Number);
  const localDate = new Date(year, month - 1, day);
  return localDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatDuration(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
