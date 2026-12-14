import { describe, expect, it } from 'vitest';
import type { DailyRecord } from '../db/types';
import { addDays } from '../lib/date';
import { findCycleStarts, predictNextOvulation, predictNextPeriodStart } from './periodPrediction';

function rec(date: string, patch: Partial<DailyRecord> = {}): DailyRecord {
  return {
    date,
    symptoms: {},
    hotflashCount: 0,
    headacheCount: 0,
    palpitationCount: 0,
    period: null,
    flow: null,
    discharge: null,
    maintenance: [],
    mood: null,
    memo: '',
    updatedAt: 0,
    ...patch,
  };
}

function periodDays(startDate: string, length: number): DailyRecord[] {
  const out: DailyRecord[] = [];
  for (let i = 0; i < length; i++) {
    out.push(rec(addDays(startDate, i), { period: 'yes', flow: 2 }));
  }
  return out;
}

describe('findCycleStarts', () => {
  it('finds only the first day of each consecutive period streak', () => {
    const records = [
      ...periodDays('2026-10-01', 5),
      ...periodDays('2026-10-29', 5),
      ...periodDays('2026-11-26', 5),
    ];
    expect(findCycleStarts(records)).toEqual(['2026-10-01', '2026-10-29', '2026-11-26']);
  });

  it('ignores days without a period', () => {
    const records = [rec('2026-10-01', { period: 'no' }), rec('2026-10-02', { period: 'yes' })];
    expect(findCycleStarts(records)).toEqual(['2026-10-02']);
  });
});

describe('predictNextPeriodStart', () => {
  it('returns null with fewer than 3 recorded cycle starts', () => {
    const records = [...periodDays('2026-10-01', 5), ...periodDays('2026-10-29', 5)];
    expect(predictNextPeriodStart(records)).toBeNull();
  });

  it('predicts the next start using the average cycle length', () => {
    // 周期: 10/1 -> 10/29 (28日) -> 11/26 (28日) なので次回予定は 12/24
    const records = [
      ...periodDays('2026-10-01', 5),
      ...periodDays('2026-10-29', 5),
      ...periodDays('2026-11-26', 5),
    ];
    expect(predictNextPeriodStart(records)).toBe('2026-12-24');
  });

  it('ignores implausible intervals (data gaps) when averaging', () => {
    const records = [
      ...periodDays('2026-08-01', 5),
      // 8/29 の記録が欠けている(異常に長い間隔になる)
      ...periodDays('2026-10-25', 5),
      ...periodDays('2026-11-22', 5),
    ];
    // 8/1→10/25 の85日は異常値として除外され、10/25→11/22 の28日だけが使われる
    expect(predictNextPeriodStart(records)).toBe('2026-12-20');
  });
});

describe('predictNextOvulation', () => {
  it('is 14 days before the predicted next period start', () => {
    const records = [
      ...periodDays('2026-10-01', 5),
      ...periodDays('2026-10-29', 5),
      ...periodDays('2026-11-26', 5),
    ];
    expect(predictNextOvulation(records)).toBe('2026-12-10'); // 12/24 の14日前
  });

  it('returns null when the period itself cannot be predicted', () => {
    const records = [...periodDays('2026-10-01', 5), ...periodDays('2026-10-29', 5)];
    expect(predictNextOvulation(records)).toBeNull();
  });
});
