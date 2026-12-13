import type { Severity } from '../db/types';
import { SEVERITY_LABELS } from '../db/types';
import { addMonths, fromDateStr, toDateStr } from '../lib/date';

const WEEKDAY_HEADERS = ['月', '火', '水', '木', '金', '土', '日'];

const LEVEL_BG: Record<Severity, string> = {
  0: 'transparent',
  1: 'var(--color-accent-soft)',
  2: 'var(--color-accent-tint)',
  3: 'var(--color-accent-strong-cal)',
};

const LEVEL_TEXT: Record<Severity, string> = {
  0: 'var(--color-ink)',
  1: 'var(--color-ink)',
  2: 'var(--color-ink)',
  3: '#ffffff',
};

interface CalendarProps {
  month: string; // 'YYYY-MM-01'
  today: string;
  severityByDate: Map<string, Severity>;
  onSelectDate: (date: string) => void;
  onChangeMonth: (month: string) => void;
}

export function Calendar({ month, today, severityByDate, onSelectDate, onChangeMonth }: CalendarProps) {
  const monthDate = fromDateStr(month);
  const year = monthDate.getFullYear();
  const monthIndex = monthDate.getMonth();
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const leadingBlanks = (firstDay.getDay() + 6) % 7; // 月曜始まり

  const cells: (string | null)[] = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => toDateStr(new Date(year, monthIndex, i + 1))),
  ];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <button
          type="button"
          aria-label="前の月"
          onClick={() => onChangeMonth(addMonths(month, -1))}
          style={{ minHeight: 'var(--tap-min)', minWidth: 'var(--tap-min)', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <svg aria-hidden="true" style={{ width: 20, height: 20, fill: 'none' }}>
            <use href="/icons.svg#icon-chevron-left" />
          </svg>
        </button>
        <strong>{year}年{monthIndex + 1}月</strong>
        <button
          type="button"
          aria-label="次の月"
          onClick={() => onChangeMonth(addMonths(month, 1))}
          style={{ minHeight: 'var(--tap-min)', minWidth: 'var(--tap-min)', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <svg aria-hidden="true" style={{ width: 20, height: 20, fill: 'none' }}>
            <use href="/icons.svg#icon-chevron-right" />
          </svg>
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
        {WEEKDAY_HEADERS.map((w) => (
          <div key={w} style={{ textAlign: 'center', fontSize: 11, color: 'var(--color-sub)' }}>
            {w}
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
        {cells.map((date, i) => {
          if (!date) return <div key={`blank-${i}`} />;
          const severity = severityByDate.get(date);
          const isToday = date === today;
          const day = fromDateStr(date).getDate();
          return (
            <button
              key={date}
              type="button"
              onClick={() => onSelectDate(date)}
              aria-label={`${day}日: ${severity !== undefined ? SEVERITY_LABELS[severity] : '記録なし'}`}
              style={{
                aspectRatio: '1 / 1',
                minHeight: 36,
                borderRadius: 8,
                border: isToday ? '2px solid var(--color-accent)' : '1px solid var(--color-line)',
                background: severity !== undefined ? LEVEL_BG[severity] : 'var(--color-surface)',
                color: severity !== undefined ? LEVEL_TEXT[severity] : 'var(--color-ink)',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 12, marginTop: 10, flexWrap: 'wrap', fontSize: 11, color: 'var(--color-sub)' }}>
        {([1, 2, 3] as Severity[]).map((level) => (
          <span key={level} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span
              aria-hidden="true"
              style={{ width: 12, height: 12, borderRadius: 3, background: LEVEL_BG[level], display: 'inline-block' }}
            />
            {SEVERITY_LABELS[level]}
          </span>
        ))}
      </div>
    </div>
  );
}
