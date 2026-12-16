import { describe, expect, it } from 'vitest';
import type { DailyRecord } from '../db/types';
import {
  average,
  compareTrend,
  hasConsecutiveHeavyFlow,
  hasConsecutiveSymptom,
  max,
  medicationAdherenceRate,
  symptomCountOfDay,
  symptomOccurrenceCount,
} from './aggregate';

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

describe('symptomOccurrenceCount', () => {
  it('counts the days a symptom was selected', () => {
    const records = [
      rec('2026-12-01', { symptoms: ['hotflash'] }),
      rec('2026-12-02', { symptoms: [] }),
      rec('2026-12-03', { symptoms: ['hotflash', 'chills'] }),
    ];
    expect(symptomOccurrenceCount(records, 'hotflash')).toBe(2);
    expect(symptomOccurrenceCount(records, 'chills')).toBe(1);
    expect(symptomOccurrenceCount(records, 'nausea')).toBe(0);
  });
});

describe('symptomCountOfDay', () => {
  it('returns how many symptoms were selected that day', () => {
    expect(symptomCountOfDay(rec('2026-12-01', { symptoms: ['hotflash', 'headache', 'chills'] }))).toBe(3);
  });

  it('returns 0 when no symptoms recorded', () => {
    expect(symptomCountOfDay(rec('2026-12-01'))).toBe(0);
  });
});

describe('average / max', () => {
  it('computes average and max of a list of numbers', () => {
    expect(average([1, 2, 3])).toBe(2);
    expect(max([1, 2, 3])).toBe(3);
  });

  it('returns null average/max for empty input', () => {
    expect(average([])).toBeNull();
    expect(max([])).toBeNull();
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

describe('hasConsecutiveSymptom', () => {
  it('detects 3+ consecutive days a symptom was selected', () => {
    const records = [
      rec('2026-12-01', { symptoms: ['hotflash'] }),
      rec('2026-12-02', { symptoms: ['hotflash'] }),
      rec('2026-12-03', { symptoms: ['hotflash'] }),
    ];
    expect(hasConsecutiveSymptom(records, 'hotflash')).toBe(true);
  });

  it('is false when below the threshold', () => {
    const records = [
      rec('2026-12-01', { symptoms: ['hotflash'] }),
      rec('2026-12-02', { symptoms: [] }),
      rec('2026-12-03', { symptoms: ['hotflash'] }),
    ];
    expect(hasConsecutiveSymptom(records, 'hotflash')).toBe(false);
  });
});
