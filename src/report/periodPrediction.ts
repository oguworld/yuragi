import type { DailyRecord } from '../db/types';
import { addDays, diffDays } from '../lib/date';

const MIN_CYCLE_DAYS = 14; // これより短い間隔は記録の重複等とみなし周期に含めない
const MAX_CYCLE_DAYS = 60; // これより長い間隔は記録漏れ等とみなし周期に含めない

function hasPeriod(record: DailyRecord | undefined): boolean {
  return record?.period === 'yes' || record?.period === 'spotting';
}

/** 月経が「始まった日」(前日は記録なし/非該当、当日はあり)の一覧を日付順に返す */
export function findCycleStarts(records: DailyRecord[]): string[] {
  const byDate = new Map(records.map((r) => [r.date, r]));
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const starts: string[] = [];
  for (const r of sorted) {
    if (!hasPeriod(r)) continue;
    const prevDate = addDays(r.date, -1);
    if (!hasPeriod(byDate.get(prevDate))) {
      starts.push(r.date);
    }
  }
  return starts;
}

/**
 * 過去の記録から次回の月経開始予定日を推定する(目安)。
 * 周期が2回分以上(開始日が3件以上)ないと推定しない。
 */
export function predictNextPeriodStart(records: DailyRecord[]): string | null {
  const starts = findCycleStarts(records);
  if (starts.length < 3) return null;

  const intervals: number[] = [];
  for (let i = 1; i < starts.length; i++) {
    const days = diffDays(starts[i - 1], starts[i]);
    if (days >= MIN_CYCLE_DAYS && days <= MAX_CYCLE_DAYS) intervals.push(days);
  }
  if (intervals.length === 0) return null;

  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const lastStart = starts[starts.length - 1];
  return addDays(lastStart, Math.round(avg));
}

const LUTEAL_PHASE_DAYS = 14; // 排卵日から次の月経開始までの日数(目安、個人差あり)

/**
 * 次回の排卵予定日を推定する(目安)。黄体期を一般的な目安の14日として、
 * 次回月経開始予定日から逆算する。
 */
export function predictNextOvulation(records: DailyRecord[]): string | null {
  const nextStart = predictNextPeriodStart(records);
  if (!nextStart) return null;
  return addDays(nextStart, -LUTEAL_PHASE_DAYS);
}
