import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDuration,
  getNextRecurrenceDate,
  isValidDateKey,
  shiftDateKey,
} from '../src/utils/dateUtils.js';

describe('dateUtils', () => {
  it('validates YYYY-MM-DD keys', () => {
    assert.equal(isValidDateKey('2026-12-07'), true);
    assert.equal(isValidDateKey('2026-12-7'), false);
    assert.equal(isValidDateKey(null), false);
  });

  it('shifts dates across month and year boundaries', () => {
    assert.equal(shiftDateKey('2026-12-31', 1), '2027-01-01');
    assert.equal(shiftDateKey('2026-03-01', -1), '2026-02-28');
  });

  it('computes recurrence dates for daily, weekdays, weekly, and monthly', () => {
    assert.equal(getNextRecurrenceDate('2026-12-07', 'daily'), '2026-12-08');
    // 2026-12-11 is Friday -> next weekday is Monday 2026-12-14
    assert.equal(getNextRecurrenceDate('2026-12-11', 'weekdays'), '2026-12-14');
    assert.equal(getNextRecurrenceDate('2026-12-07', 'weekly'), '2026-12-14');
    // Jan 31 -> Feb 28 (non-leap year)
    assert.equal(getNextRecurrenceDate('2026-01-31', 'monthly'), '2026-02-28');
  });

  it('formats durations cleanly', () => {
    assert.equal(formatDuration(0), '00:00');
    assert.equal(formatDuration(65), '01:05');
    assert.equal(formatDuration(3665), '1h 01m');
  });
});
