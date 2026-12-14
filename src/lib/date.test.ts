import { describe, expect, it } from 'vitest';
import { addDays, addMonths, diffDays, eachDateInRange, endOfMonth, formatDateJa, fromDateStr, startOfMonth, startOfWeek, toDateStr } from './date';

describe('date utils (local-calendar, no UTC drift)', () => {
  it('round-trips toDateStr/fromDateStr', () => {
    expect(toDateStr(fromDateStr('2026-12-13'))).toBe('2026-12-13');
  });

  it('formats with Japanese weekday', () => {
    expect(formatDateJa('2026-12-13')).toBe('12月13日(日)');
  });

  it('adds days across month boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-12-13', -13)).toBe('2026-11-30');
  });

  it('computes start of week as Monday', () => {
    expect(startOfWeek('2026-12-13')).toBe('2026-12-07'); // Sun -> preceding Mon
    expect(startOfWeek('2026-12-14')).toBe('2026-12-14'); // Mon -> itself
  });

  it('computes start/end of month', () => {
    expect(startOfMonth('2026-12-13')).toBe('2026-12-01');
    expect(endOfMonth('2026-12-13')).toBe('2026-12-31');
    expect(endOfMonth('2027-02-10')).toBe('2027-02-28');
  });

  it('adds months and clamps to day 1', () => {
    expect(addMonths('2026-12-13', 1)).toBe('2027-01-01');
    expect(addMonths('2026-12-13', -1)).toBe('2026-11-01');
  });

  it('enumerates an inclusive date range, including across month boundaries', () => {
    expect(eachDateInRange('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
    expect(eachDateInRange('2026-12-13', '2026-12-13')).toEqual(['2026-12-13']);
  });

  it('computes the day difference between two dates', () => {
    expect(diffDays('2026-12-01', '2026-12-29')).toBe(28);
    expect(diffDays('2026-12-29', '2026-12-01')).toBe(-28);
    expect(diffDays('2026-12-13', '2026-12-13')).toBe(0);
  });
});
