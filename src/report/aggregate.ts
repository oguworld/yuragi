import type { DailyRecord, SymptomKey } from '../db/types';

/** 期間内で、その症状が選択されていた日数 */
export function symptomOccurrenceCount(records: DailyRecord[], key: SymptomKey): number {
  return records.filter((r) => r.symptoms.includes(key)).length;
}

/** その日に選択されていた症状の数(推移グラフ用) */
export function symptomCountOfDay(record: DailyRecord): number {
  return record.symptoms.length;
}

export function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function max(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.max(...values);
}

export type Trend = 'increase' | 'same' | 'decrease' | 'unknown';

export function compareTrend(current: number | null, previous: number | null): Trend {
  if (current === null || previous === null) return 'unknown';
  const diff = current - previous;
  if (Math.abs(diff) < 0.05) return 'same';
  return diff > 0 ? 'increase' : 'decrease';
}

export function medicationAdherenceRate(logs: { taken: boolean }[]): number | null {
  if (logs.length === 0) return null;
  const taken = logs.filter((l) => l.taken).length;
  return taken / logs.length;
}

/** 出血量「多い」が連日続いているか(受診案内の穏やかなトリガー判定) */
export function hasConsecutiveHeavyFlow(records: DailyRecord[], minDays = 2): boolean {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  let streak = 0;
  for (const r of sorted) {
    if (r.period === 'yes' && r.flow === 3) {
      streak += 1;
      if (streak >= minDays) return true;
    } else {
      streak = 0;
    }
  }
  return false;
}

/** ある症状が連日続いているか(受診案内の穏やかなトリガー判定) */
export function hasConsecutiveSymptom(records: DailyRecord[], key: SymptomKey, minDays = 3): boolean {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  let streak = 0;
  for (const r of sorted) {
    if (r.symptoms.includes(key)) {
      streak += 1;
      if (streak >= minDays) return true;
    } else {
      streak = 0;
    }
  }
  return false;
}
