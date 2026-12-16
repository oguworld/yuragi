import type { DailyRecord } from '../db/types';
import { addDays, diffDays } from '../lib/date';

export const MIN_CYCLE_DAYS = 14; // これより短い間隔は記録の重複等とみなし周期に含めない
export const MAX_CYCLE_DAYS = 60; // これより長い間隔は記録漏れ等とみなし周期に含めない
const LUTEAL_PHASE_DAYS = 14; // 排卵日から次の月経開始までの日数(目安、個人差あり)
const FERTILE_WINDOW_BEFORE_OVULATION = 3; // 妊娠しやすい期間は排卵予定日の3日前から
const FERTILE_WINDOW_AFTER_OVULATION = 2; // 排卵予定日の2日後まで

function hasPeriod(record: DailyRecord | undefined): boolean {
  return record?.period === 'yes' || record?.period === 'spotting';
}

/**
 * 実績の月経日ごとに「生理N日目」の日数を返す(1始まり)。
 * recordsには対象期間より少し前の日も含めておくこと(周期の先頭が範囲外で
 * 切れていると、本当は2日目以降なのに1日目と誤判定されるため)。
 */
export function periodDayNumbers(records: DailyRecord[]): Map<string, number> {
  const byDate = new Map(records.map((r) => [r.date, r]));
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const result = new Map<string, number>();
  let dayNumber = 0;
  for (const r of sorted) {
    if (!hasPeriod(r)) {
      dayNumber = 0;
      continue;
    }
    const prevDate = addDays(r.date, -1);
    dayNumber = hasPeriod(byDate.get(prevDate)) ? dayNumber + 1 : 1;
    result.set(r.date, dayNumber);
  }
  return result;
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

/**
 * 次回の排卵予定日を推定する(目安)。黄体期を一般的な目安の14日として、
 * 次回月経開始予定日から逆算する。
 */
export function predictNextOvulation(records: DailyRecord[]): string | null {
  const nextStart = predictNextPeriodStart(records);
  if (!nextStart) return null;
  return addDays(nextStart, -LUTEAL_PHASE_DAYS);
}

/** 前回の月経開始日と平均周期日数から、today以降で最初に来る開始日を順算する */
export function projectPeriodStart(lastStart: string, averageCycleDays: number, today: string): string {
  let date = lastStart;
  while (date < today) {
    date = addDays(date, averageCycleDays);
  }
  return date;
}

/**
 * 次回の月経開始予定日を決定する。実績データから3周期分以上の推定ができればそれを優先し、
 * できない場合は設定で手入力された「前回の開始日+平均周期日数」から見込みを計算する(フォールバック)。
 */
export function resolveNextPeriodStart(
  records: DailyRecord[],
  manualLastPeriodStart: string | null,
  manualAverageCycleDays: number | null,
  today: string,
): string | null {
  const fromHistory = predictNextPeriodStart(records);
  if (fromHistory) return fromHistory;
  if (manualLastPeriodStart && manualAverageCycleDays && manualAverageCycleDays > 0) {
    return projectPeriodStart(manualLastPeriodStart, manualAverageCycleDays, today);
  }
  return null;
}

/** 次回月経開始予定日から排卵予定日(目安、黄体期14日で逆算)を求める */
export function ovulationDateFrom(nextPeriodStart: string | null): string | null {
  if (!nextPeriodStart) return null;
  return addDays(nextPeriodStart, -LUTEAL_PHASE_DAYS);
}

/**
 * 次回月経開始予定日から「妊娠しやすい期間」を求める(目安)。
 * 排卵予定日(次回月経開始予定日の14日前)を中心に、その3日前〜2日後までの幅。
 */
export function fertileWindowFrom(nextPeriodStart: string | null): { start: string; end: string } | null {
  if (!nextPeriodStart) return null;
  const ovulation = ovulationDateFrom(nextPeriodStart);
  if (!ovulation) return null;
  return {
    start: addDays(ovulation, -FERTILE_WINDOW_BEFORE_OVULATION),
    end: addDays(ovulation, FERTILE_WINDOW_AFTER_OVULATION),
  };
}
