import type { DailyRecord, Severity, SymptomKey } from '../db/types';

export function severityValues(records: DailyRecord[], key: SymptomKey): Severity[] {
  return records
    .map((r) => r.symptoms[key])
    .filter((v): v is Severity => v !== undefined);
}

export function maxSeverityOfDay(record: DailyRecord): Severity | null {
  const values = Object.values(record.symptoms).filter((v): v is Severity => v !== undefined);
  if (values.length === 0) return null;
  return Math.max(...values) as Severity;
}

/** symptomがnullなら「その日の最大段階」、指定されていればその症状の段階だけを集計する */
export function valuesForSelection(records: DailyRecord[], symptom: SymptomKey | null): Severity[] {
  if (symptom === null) {
    return records
      .map(maxSeverityOfDay)
      .filter((v): v is Severity => v !== null);
  }
  return severityValues(records, symptom);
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

// 日付文字列はタイムゾーンを持たないため、常にUTC基準で統一して扱う(ローカル時刻を混ぜると
// toISOStringとの変換でずれるため)。
function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function parseDateStr(s: string): Date {
  return new Date(`${s}T00:00:00Z`);
}

/** [startDate, endDate] と同じ日数だけ直前に遡った期間を返す */
export function previousPeriod(
  startDate: string,
  endDate: string,
): { startDate: string; endDate: string } {
  const start = parseDateStr(startDate);
  const end = parseDateStr(endDate);
  const lengthMs = end.getTime() - start.getTime();
  const prevEnd = new Date(start.getTime() - 24 * 60 * 60 * 1000);
  const prevStart = new Date(prevEnd.getTime() - lengthMs);
  return { startDate: toDateStr(prevStart), endDate: toDateStr(prevEnd) };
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

/** 「重い(3)」症状が続いているか */
export function hasConsecutiveSevereSymptom(records: DailyRecord[], key: SymptomKey, minDays = 3): boolean {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  let streak = 0;
  for (const r of sorted) {
    if (r.symptoms[key] === 3) {
      streak += 1;
      if (streak >= minDays) return true;
    } else {
      streak = 0;
    }
  }
  return false;
}
