// 「端末ローカルの日付」を扱うユーティリティ。
// `new Date('YYYY-MM-DD')` はUTC深夜として解釈されるため、タイムゾーンによっては
// 表示が前後の日にずれる。アプリ内で日付文字列⇔Dateを変換する際は必ずこちらを使う。

export function todayStr(now: Date = new Date()): string {
  return toDateStr(now);
}

export function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromDateStr(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr: string, delta: number): string {
  const d = fromDateStr(dateStr);
  d.setDate(d.getDate() + delta);
  return toDateStr(d);
}

const WEEKDAY_JA = ['日', '月', '火', '水', '木', '金', '土'];

export function formatDateJa(dateStr: string): string {
  const d = fromDateStr(dateStr);
  return `${d.getMonth() + 1}月${d.getDate()}日(${WEEKDAY_JA[d.getDay()]})`;
}

export function startOfWeek(dateStr: string): string {
  const d = fromDateStr(dateStr);
  const diff = (d.getDay() + 6) % 7; // 月曜始まり
  d.setDate(d.getDate() - diff);
  return toDateStr(d);
}

export function startOfMonth(dateStr: string): string {
  const d = fromDateStr(dateStr);
  return toDateStr(new Date(d.getFullYear(), d.getMonth(), 1));
}

export function endOfMonth(dateStr: string): string {
  const d = fromDateStr(dateStr);
  return toDateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function addMonths(dateStr: string, delta: number): string {
  const d = fromDateStr(dateStr);
  return toDateStr(new Date(d.getFullYear(), d.getMonth() + delta, 1));
}
