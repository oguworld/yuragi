import { describe, expect, it } from 'vitest';
import type { DailyRecord } from '../db/types';
import { addDays } from '../lib/date';
import {
  fertileWindowFrom,
  findCycleStarts,
  ovulationDateFrom,
  periodDayNumbers,
  predictNextOvulation,
  predictNextPeriodStart,
  projectPeriodStart,
  resolveNextPeriodStart,
} from './periodPrediction';

function rec(date: string, patch: Partial<DailyRecord> = {}): DailyRecord {
  return {
    date,
    symptoms: [],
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

describe('ovulationDateFrom / fertileWindowFrom', () => {
  it('computes the ovulation date and the fertile window around it', () => {
    // 次回月経開始予定日が 2026-12-24 の場合:
    // 排卵予定日 = 12/24 - 14日 = 12/10
    // 妊娠しやすい期間 = 12/10 の3日前(12/7)〜2日後(12/12)
    expect(ovulationDateFrom('2026-12-24')).toBe('2026-12-10');
    expect(fertileWindowFrom('2026-12-24')).toEqual({ start: '2026-12-07', end: '2026-12-12' });
  });

  it('returns null when there is no predicted period start', () => {
    expect(ovulationDateFrom(null)).toBeNull();
    expect(fertileWindowFrom(null)).toBeNull();
  });
});

describe('projectPeriodStart', () => {
  it('advances by the cycle length until reaching today or later', () => {
    expect(projectPeriodStart('2026-10-01', 28, '2026-12-01')).toBe('2026-12-24');
  });

  it('returns the start date itself if it is already today or later', () => {
    expect(projectPeriodStart('2026-12-20', 28, '2026-12-15')).toBe('2026-12-20');
  });
});

describe('resolveNextPeriodStart', () => {
  it('prefers the history-based prediction when enough cycles are recorded', () => {
    const records = [
      ...periodDays('2026-10-01', 5),
      ...periodDays('2026-10-29', 5),
      ...periodDays('2026-11-26', 5),
    ];
    expect(resolveNextPeriodStart(records, '2020-01-01', 35, '2026-12-01')).toBe('2026-12-24');
  });

  it('falls back to the manually entered cycle when history is insufficient', () => {
    expect(resolveNextPeriodStart([], '2026-10-01', 28, '2026-12-01')).toBe('2026-12-24');
  });

  it('returns null when neither history nor manual settings are available', () => {
    expect(resolveNextPeriodStart([], null, null, '2026-12-01')).toBeNull();
  });
});

describe('periodDayNumbers', () => {
  it('numbers consecutive period days starting from 1', () => {
    const records = periodDays('2026-12-01', 4);
    expect(periodDayNumbers(records)).toEqual(
      new Map([
        ['2026-12-01', 1],
        ['2026-12-02', 2],
        ['2026-12-03', 3],
        ['2026-12-04', 4],
      ]),
    );
  });

  it('resets the count after a gap and ignores non-period days', () => {
    const records = [...periodDays('2026-12-01', 2), rec('2026-12-03', { period: 'no' }), ...periodDays('2026-12-29', 3)];
    const result = periodDayNumbers(records);
    expect(result.get('2026-12-01')).toBe(1);
    expect(result.get('2026-12-02')).toBe(2);
    expect(result.has('2026-12-03')).toBe(false);
    expect(result.get('2026-12-29')).toBe(1);
    expect(result.get('2026-12-30')).toBe(2);
    expect(result.get('2026-12-31')).toBe(3);
  });
});
