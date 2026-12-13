import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar } from '../components/Calendar';
import { LineChart, type LineChartPoint } from '../components/LineChart';
import { getRecordsInRange } from '../db/records';
import type { DailyRecord, Severity, SymptomKey } from '../db/types';
import { SEVERITY_LABELS, SYMPTOM_KEYS, SYMPTOM_LABELS } from '../db/types';
import {
  average,
  compareTrend,
  max,
  previousPeriod,
  valuesForSelection,
  type Trend,
} from '../report/aggregate';
import { addDays, endOfMonth, fromDateStr, startOfMonth, todayStr } from '../lib/date';

type PeriodMode = 'week' | 'month' | 'quarter';

const PERIOD_OPTIONS: { value: PeriodMode; label: string; days: number; prevLabel: string }[] = [
  { value: 'week', label: '週', days: 7, prevLabel: '前週' },
  { value: 'month', label: '月', days: 30, prevLabel: '前月' },
  { value: 'quarter', label: '3か月', days: 90, prevLabel: '前の3か月' },
];

const WEEKDAY_SHORT = ['月', '火', '水', '木', '金', '土', '日'];
const MIN_RECORDS_FOR_GRAPH = 3;

function valueForDate(record: DailyRecord | undefined, symptom: SymptomKey | null): number | null {
  if (!record) return null;
  if (symptom === null) {
    const values = Object.values(record.symptoms).filter((v): v is Severity => v !== undefined);
    return values.length === 0 ? null : Math.max(...values);
  }
  const v = record.symptoms[symptom];
  return v === undefined ? null : v;
}

function shortLabel(date: string, mode: PeriodMode): string {
  const d = fromDateStr(date);
  if (mode === 'week') return WEEKDAY_SHORT[(d.getDay() + 6) % 7];
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function trendText(trend: Trend, prevLabel: string): string {
  switch (trend) {
    case 'increase':
      return `${prevLabel}と比べて増加しています`;
    case 'decrease':
      return `${prevLabel}と比べて減少しています`;
    case 'same':
      return `${prevLabel}と比べて変化はありません`;
    default:
      return '比較できるデータがまだありません';
  }
}

export function Review() {
  const navigate = useNavigate();
  const today = todayStr();
  const [symptom, setSymptom] = useState<SymptomKey | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(startOfMonth(today));
  const [periodMode, setPeriodMode] = useState<PeriodMode>('week');

  const monthRecords = useLiveQuery(
    () => getRecordsInRange(startOfMonth(calendarMonth), endOfMonth(calendarMonth)),
    [calendarMonth],
  );

  const periodOption = PERIOD_OPTIONS.find((p) => p.value === periodMode)!;
  const periodStart = addDays(today, -(periodOption.days - 1));
  const periodRecords = useLiveQuery(() => getRecordsInRange(periodStart, today), [periodStart, today]);

  const prev = previousPeriod(periodStart, today);
  const prevRecords = useLiveQuery(
    () => getRecordsInRange(prev.startDate, prev.endDate),
    [prev.startDate, prev.endDate],
  );

  if (!monthRecords || !periodRecords || !prevRecords) return null;

  const severityByDate = new Map<string, Severity>();
  for (const rec of monthRecords) {
    const v = valueForDate(rec, symptom);
    if (v !== null) severityByDate.set(rec.date, v as Severity);
  }

  const recordByDate = new Map(periodRecords.map((r) => [r.date, r]));
  const chartData: LineChartPoint[] = Array.from({ length: periodOption.days }, (_, i) => {
    const date = addDays(periodStart, i);
    return { label: shortLabel(date, periodMode), value: valueForDate(recordByDate.get(date), symptom) };
  });

  const currentValues = valuesForSelection(periodRecords, symptom);
  const prevValues = valuesForSelection(prevRecords, symptom);
  const avg = average(currentValues);
  const peak = max(currentValues);
  const trend = compareTrend(avg, average(prevValues));
  const title = symptom === null ? '症状全体(その日の最大)' : SYMPTOM_LABELS[symptom];
  const hasEnoughData = periodRecords.length >= MIN_RECORDS_FOR_GRAPH;

  const ariaSummary = `${title}の推移。平均${avg !== null ? avg.toFixed(1) : 'データなし'}(0〜3の段階)、${trendText(trend, periodOption.prevLabel)}`;

  return (
    <div>
      <section className="card">
        <h3 style={{ marginTop: 0, fontSize: 14 }}>症状で絞り込む</h3>
        <div role="group" aria-label="症状で絞り込む" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="chip" aria-pressed={symptom === null} onClick={() => setSymptom(null)}>
            すべて
          </button>
          {SYMPTOM_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={symptom === key}
              onClick={() => setSymptom(key)}
            >
              {SYMPTOM_LABELS[key]}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <Calendar
          month={calendarMonth}
          today={today}
          severityByDate={severityByDate}
          onSelectDate={(date) => navigate(`/record?date=${date}`)}
          onChangeMonth={setCalendarMonth}
        />
      </section>

      <section className="card">
        <div role="group" aria-label="期間" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className="chip"
              aria-pressed={periodMode === opt.value}
              onClick={() => setPeriodMode(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {!hasEnoughData ? (
          <p className="notice" style={{ margin: 0 }}>記録がたまるとここに表示されます。</p>
        ) : (
          <>
            <LineChart data={chartData} ariaLabel={ariaSummary} />
            <div style={{ marginTop: 12 }}>
              <p style={{ margin: '4px 0' }}>
                期間内の平均: {avg !== null ? avg.toFixed(1) : '-'}(0=なし〜3=重い)
              </p>
              <p style={{ margin: '4px 0' }}>
                期間内の最大: {peak !== null ? SEVERITY_LABELS[peak as Severity] : '-'}
              </p>
              <p style={{ margin: '4px 0' }}>{trendText(trend, periodOption.prevLabel)}</p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
