import { describe, expect, it } from 'vitest';
import type { DailyRecord } from '../db/types';
import {
  average,
  compareTrend,
  hasConsecutiveHeavyFlow,
  hasConsecutiveSevereSymptom,
  max,
  maxSeverityOfDay,
  medicationAdherenceRate,
  previousPeriod,
  severityValues,
  valuesForSelection,
} from './aggregate';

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

describe('severityValues / average / max', () => {
  it('collects only defined severities for a symptom', () => {
    const records = [
      rec('2026-12-01', { symptoms: { hotflash: 1 } }),
      rec('2026-12-02', { symptoms: {} }),
      rec('2026-12-03', { symptoms: { hotflash: 3 } }),
    ];
    expect(severityValues(records, 'hotflash')).toEqual([1, 3]);
    expect(average(severityValues(records, 'hotflash'))).toBe(2);
    expect(max(severityValues(records, 'hotflash'))).toBe(3);
  });

  it('returns null average/max for empty input', () => {
    expect(average([])).toBeNull();
    expect(max([])).toBeNull();
  });
});

describe('maxSeverityOfDay', () => {
  it('returns the highest severity recorded that day', () => {
    const r = rec('2026-12-01', { symptoms: { hotflash: 1, headache: 3, chills: 2 } });
    expect(maxSeverityOfDay(r)).toBe(3);
  });

  it('returns null when no symptoms recorded', () => {
    expect(maxSeverityOfDay(rec('2026-12-01'))).toBeNull();
  });
});

describe('valuesForSelection', () => {
  const records = [
    rec('2026-12-01', { symptoms: { hotflash: 1, headache: 3 } }),
    rec('2026-12-02', { symptoms: {} }), // 記録はあるが症状値なし -> 除外される
    rec('2026-12-03', { symptoms: { hotflash: 2 } }),
  ];

  it('returns per-day max when symptom is null', () => {
    expect(valuesForSelection(records, null)).toEqual([3, 2]);
  });

  it('returns a single symptom series when specified', () => {
    expect(valuesForSelection(records, 'hotflash')).toEqual([1, 2]);
  });
});

describe('compareTrend', () => {
  it('detects increase/decrease/same', () => {
    expect(compareTrend(2, 1)).toBe('increase');
    expect(compareTrend(1, 2)).toBe('decrease');
    expect(compareTrend(1, 1)).toBe('same');
  });

  it('is unknown when either side is missing', () => {
    expect(compareTrend(null, 1)).toBe('unknown');
    expect(compareTrend(1, null)).toBe('unknown');
  });
});

describe('previousPeriod', () => {
  it('shifts back by the same length immediately before the period', () => {
    expect(previousPeriod('2026-12-08', '2026-12-14')).toEqual({
      startDate: '2026-12-01',
      endDate: '2026-12-07',
    });
  });
});

describe('medicationAdherenceRate', () => {
  it('computes the ratio of taken logs', () => {
    expect(
      medicationAdherenceRate([{ taken: true }, { taken: true }, { taken: false }, { taken: true }]),
    ).toBe(0.75);
  });

  it('returns null for empty logs', () => {
    expect(medicationAdherenceRate([])).toBeNull();
  });
});

describe('hasConsecutiveHeavyFlow', () => {
  it('detects 2+ consecutive days of heavy flow', () => {
    const records = [
      rec('2026-12-01', { period: 'yes', flow: 3 }),
      rec('2026-12-02', { period: 'yes', flow: 3 }),
    ];
    expect(hasConsecutiveHeavyFlow(records)).toBe(true);
  });

  it('is false when a non-heavy day breaks the streak', () => {
    const records = [
      rec('2026-12-01', { period: 'yes', flow: 3 }),
      rec('2026-12-02', { period: 'yes', flow: 1 }),
    ];
    expect(hasConsecutiveHeavyFlow(records)).toBe(false);
  });
});

describe('hasConsecutiveSevereSymptom', () => {
  it('detects 3+ consecutive severe days for a symptom', () => {
    const records = [
      rec('2026-12-01', { symptoms: { hotflash: 3 } }),
      rec('2026-12-02', { symptoms: { hotflash: 3 } }),
      rec('2026-12-03', { symptoms: { hotflash: 3 } }),
    ];
    expect(hasConsecutiveSevereSymptom(records, 'hotflash')).toBe(true);
  });

  it('is false when below the threshold', () => {
    const records = [
      rec('2026-12-01', { symptoms: { hotflash: 3 } }),
      rec('2026-12-02', { symptoms: { hotflash: 2 } }),
      rec('2026-12-03', { symptoms: { hotflash: 3 } }),
    ];
    expect(hasConsecutiveSevereSymptom(records, 'hotflash')).toBe(false);
  });
});
