import type { SymptomKey } from '../db/types';
import { SYMPTOM_ABBR, SYMPTOM_LABELS } from '../db/types';
import { addMonths, fromDateStr, toDateStr } from '../lib/date';

const WEEKDAY_HEADERS = ['月', '火', '水', '木', '金', '土', '日'];

interface PeriodCalendarProps {
  month: string; // 'YYYY-MM-01'
  today: string;
  periodDates: Set<string>; // 月経の記録がある日(実績)
  periodDayNumbers: Map<string, number>; // 実績月経日の「生理N日目」(1始まり)
  predictedPeriodDate: string | null; // 次回の月経開始予定日(目安、1日のみ)
  fertileWindow: { start: string; end: string } | null; // 妊娠しやすい期間(目安、排卵予定日を含む帯)
  memoDates: Set<string>; // 備考が書かれている日
  symptomsByDate: Map<string, SymptomKey[]>; // その日に選択された症状(一文字の略号で表示)
  maintenanceDates: Set<string>; // メンテナンスの記録がある日
  onSelectDate: (date: string) => void;
  onChangeMonth: (month: string) => void;
}

function isInRange(date: string, range: { start: string; end: string } | null): boolean {
  return range !== null && date >= range.start && date <= range.end;
}

export function PeriodCalendar({
  month,
  today,
  periodDates,
  periodDayNumbers,
  predictedPeriodDate,
  fertileWindow,
  memoDates,
  symptomsByDate,
  maintenanceDates,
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6, marginBottom: 4 }}>
        {WEEKDAY_HEADERS.map((w) => (
          <div key={w} style={{ textAlign: 'center', fontSize: 12, color: 'var(--color-sub)' }}>
            {w}
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
        {cells.map((date, i) => {
          if (!date) return <div key={`blank-${i}`} />;
          const isToday = date === today;
          const isPeriod = periodDates.has(date);
          const isPredictedPeriod = !isPeriod && date === predictedPeriodDate;
          const isFertile = !isPeriod && !isPredictedPeriod && isInRange(date, fertileWindow);
          const hasMemo = memoDates.has(date);
          const symptoms = symptomsByDate.get(date) ?? [];
          const hasMaintenance = maintenanceDates.has(date);
          const dayNumber = periodDayNumbers.get(date);
          const day = fromDateStr(date).getDate();

          const labelParts: string[] = [];
          if (isPeriod) labelParts.push(dayNumber ? `月経の記録あり(生理${dayNumber}日目)` : '月経の記録あり');
          if (isPredictedPeriod) labelParts.push('次回の月経開始予定日(目安)');
          if (isFertile) labelParts.push('妊娠しやすい期間(目安)');
          if (hasMemo) labelParts.push('備考あり');
          if (symptoms.length > 0) labelParts.push(`症状: ${symptoms.map((k) => SYMPTOM_LABELS[k]).join('、')}`);
          if (hasMaintenance) labelParts.push('メンテナンスの記録あり');
          if (labelParts.length === 0) labelParts.push('記録なし');

          return (
            <button
              key={date}
              type="button"
              onClick={() => onSelectDate(date)}
              aria-label={`${day}日: ${labelParts.join('、')}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                aspectRatio: '1 / 1',
                minWidth: 0,
                padding: '4px 2px',
                borderRadius: 8,
                border: isToday
                  ? '2px solid var(--color-accent)'
                  : isPredictedPeriod
                    ? '2px dashed var(--color-accent)'
                    : '1px solid var(--color-line)',
                background: isPeriod
                  ? 'var(--color-accent-strong-cal)'
                  : isPredictedPeriod || isFertile
                    ? 'var(--color-accent-soft)'
                    : 'var(--color-surface)',
                color: isPeriod ? '#ffffff' : 'var(--color-ink)',
                fontSize: 15,
                cursor: 'pointer',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  {day}
                  {hasMaintenance && (
                    <span
                      aria-hidden="true"
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: '50%',
                        background: isPeriod ? '#ffffff' : 'var(--color-accent)',
                        flexShrink: 0,
                      }}
                    />
                  )}
                </span>
                {hasMemo && (
                  <span aria-hidden="true" style={{ fontSize: 11, lineHeight: 1 }}>
                    ★
                  </span>
                )}
              </span>

              <span
                aria-hidden="true"
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: 1,
                  fontSize: 11,
                  fontWeight: 700,
                  lineHeight: 1.1,
                  overflow: 'hidden',
                }}
              >
                {symptoms.map((key) => (
                  <span key={key}>{SYMPTOM_ABBR[key]}</span>
                ))}
              </span>

              <span aria-hidden="true" style={{ fontSize: 10, lineHeight: 1, minHeight: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {isPeriod && dayNumber !== undefined ? (
                  `${dayNumber}日目`
                ) : isFertile ? (
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: '50%',
                      border: '1.5px solid var(--color-accent)',
                      boxSizing: 'border-box',
                    }}
                  />
                ) : null}
              </span>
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
            style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--color-accent-soft)', display: 'inline-block', position: 'relative' }}
          >
            <span style={{ position: 'absolute', inset: 2, borderRadius: '50%', border: '1.3px solid var(--color-accent)' }} />
          </span>
          妊娠しやすい期間
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span aria-hidden="true" style={{ fontSize: 11 }}>★</span>
          備考あり
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span aria-hidden="true" style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--color-accent)', display: 'inline-block' }} />
          メンテナンスの記録
        </span>
      </div>
      <p className="notice" style={{ marginTop: 4, marginBottom: 0 }}>
        マス目の文字は選んだ症状の一文字目です(例: ホ=ホットフラッシュ、腰=腰痛)。日付をタップすると詳しい内容を確認できます。
      </p>
      <p className="notice" style={{ marginTop: 4, marginBottom: 0 }}>
        予定日・期間はこれまでの記録からの目安です。診断や断定ではありません。
      </p>
    </div>
  );
}
