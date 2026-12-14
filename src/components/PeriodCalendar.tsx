import { addMonths, fromDateStr, toDateStr } from '../lib/date';

const WEEKDAY_HEADERS = ['月', '火', '水', '木', '金', '土', '日'];

interface PeriodCalendarProps {
  month: string; // 'YYYY-MM-01'
  today: string;
  periodDates: Set<string>; // 月経の記録がある日(実績)
  predictedPeriodDate: string | null; // 次回の月経開始予定日(目安、1日のみ)
  predictedOvulationDate: string | null; // 次回の排卵予定日(目安、1日のみ)
  memoDates: Set<string>; // 備考が書かれている日
  detailDates: Set<string>; // 症状・メンテナンスの記録がある日
  onSelectDate: (date: string) => void;
  onChangeMonth: (month: string) => void;
}

export function PeriodCalendar({
  month,
  today,
  periodDates,
  predictedPeriodDate,
  predictedOvulationDate,
  memoDates,
  detailDates,
  onSelectDate,
  onChangeMonth,
}: PeriodCalendarProps) {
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
          const isToday = date === today;
          const isPeriod = periodDates.has(date);
          const isPredictedPeriod = !isPeriod && date === predictedPeriodDate;
          const isPredictedOvulation = !isPeriod && !isPredictedPeriod && date === predictedOvulationDate;
          const hasMemo = memoDates.has(date);
          const hasDetail = detailDates.has(date);
          const day = fromDateStr(date).getDate();

          const labelParts: string[] = [];
          if (isPeriod) labelParts.push('月経の記録あり');
          if (isPredictedPeriod) labelParts.push('次回の月経開始予定日(目安)');
          if (isPredictedOvulation) labelParts.push('排卵予定日(目安)');
          if (hasMemo) labelParts.push('備考あり');
          if (hasDetail) labelParts.push('症状・メンテナンスの記録あり');
          if (labelParts.length === 0) labelParts.push('記録なし');

          return (
            <button
              key={date}
              type="button"
              onClick={() => onSelectDate(date)}
              aria-label={`${day}日: ${labelParts.join('、')}`}
              style={{
                position: 'relative',
                aspectRatio: '1 / 1',
                minHeight: 36,
                borderRadius: 8,
                border: isToday
                  ? '2px solid var(--color-accent)'
                  : isPredictedPeriod
                    ? '2px dashed var(--color-accent)'
                    : isPredictedOvulation
                      ? '2px dotted var(--color-accent)'
                      : '1px solid var(--color-line)',
                background: isPeriod
                  ? 'var(--color-accent-strong-cal)'
                  : isPredictedPeriod || isPredictedOvulation
                    ? 'var(--color-accent-soft)'
                    : 'var(--color-surface)',
                color: isPeriod ? '#ffffff' : 'var(--color-ink)',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {day}
              {hasMemo && (
                <span aria-hidden="true" style={{ position: 'absolute', top: 1, right: 2, fontSize: 9, lineHeight: 1 }}>
                  ★
                </span>
              )}
              {hasDetail && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    bottom: 2,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    background: isPeriod ? '#ffffff' : 'var(--color-accent)',
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap', fontSize: 11, color: 'var(--color-sub)' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--color-accent-strong-cal)', display: 'inline-block' }} />
          月経の記録
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span
            aria-hidden="true"
            style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--color-accent-soft)', border: '1.5px dashed var(--color-accent)', boxSizing: 'border-box', display: 'inline-block' }}
          />
          月経予定日
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span
            aria-hidden="true"
            style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--color-accent-soft)', border: '1.5px dotted var(--color-accent)', boxSizing: 'border-box', display: 'inline-block' }}
          />
          排卵予定日
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span aria-hidden="true" style={{ fontSize: 11 }}>★</span>
          備考あり
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span aria-hidden="true" style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--color-accent)', display: 'inline-block' }} />
          症状・メンテナンスの記録
        </span>
      </div>
      <p className="notice" style={{ marginTop: 8, marginBottom: 0 }}>
        予定日はこれまでの記録からの目安です。診断や断定ではありません。
      </p>
    </div>
  );
}
