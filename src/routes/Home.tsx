import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { DaySummaryModal } from '../components/DaySummaryModal';
import { PeriodCalendar } from '../components/PeriodCalendar';
import { TutorialModal } from '../components/TutorialModal';
import { addDays, endOfMonth, formatDateJa, startOfMonth, todayStr } from '../lib/date';
import { hasSeenTutorial, markTutorialSeen } from '../lib/tutorialSeen';
import { getLogsForDate, listMedications, setTaken } from '../db/medications';
import { getRecordsInRange } from '../db/records';
import { getSettings } from '../db/settings';
import type { SymptomKey } from '../db/types';
import { SYMPTOM_KEYS } from '../db/types';
import { hasConsecutiveHeavyFlow, hasConsecutiveSymptom } from '../report/aggregate';
import { fertileWindowFrom, periodDayNumbers, resolveNextPeriodStart } from '../report/periodPrediction';

const CONSULT_ADVISORY_WINDOW_DAYS = 14;
const PERIOD_HISTORY_DAYS = 180; // 周期推定に使う過去の参照期間(約6か月)
const PERIOD_DAY_NUMBER_LOOKBACK_DAYS = 14; // 月経日数の数え上げで、月初に月経が続いている場合に備えた余裕日数

export function Home() {
  const today = todayStr();
  const navigate = useNavigate();
  const medications = useLiveQuery(() => listMedications(), []);
  const logs = useLiveQuery(() => getLogsForDate(today), [today]);
  const settings = useLiveQuery(() => getSettings(), []);

  const [calendarMonth, setCalendarMonth] = useState(startOfMonth(today));
  const monthRecords = useLiveQuery(
    () => getRecordsInRange(startOfMonth(calendarMonth), endOfMonth(calendarMonth)),
    [calendarMonth],
  );
  const periodHistoryStart = addDays(today, -(PERIOD_HISTORY_DAYS - 1));
  const periodHistoryRecords = useLiveQuery(
    () => getRecordsInRange(periodHistoryStart, today),
    [periodHistoryStart, today],
  );
  const dayNumberRangeStart = addDays(startOfMonth(calendarMonth), -PERIOD_DAY_NUMBER_LOOKBACK_DAYS);
  const dayNumberRecords = useLiveQuery(
    () => getRecordsInRange(dayNumberRangeStart, endOfMonth(calendarMonth)),
    [dayNumberRangeStart, calendarMonth],
  );

  const advisoryWindowStart = addDays(today, -(CONSULT_ADVISORY_WINDOW_DAYS - 1));
  const recentRecords = useLiveQuery(
    () => getRecordsInRange(advisoryWindowStart, today),
    [advisoryWindowStart, today],
  );
  const showConsultAdvisory = Boolean(
    recentRecords &&
      (hasConsecutiveHeavyFlow(recentRecords) ||
        SYMPTOM_KEYS.some((key) => hasConsecutiveSymptom(recentRecords, key))),
  );

  const [summaryDate, setSummaryDate] = useState<string | null>(null);

  const [showTutorial, setShowTutorial] = useState(() => !hasSeenTutorial());

  function closeTutorial() {
    markTutorialSeen();
    setShowTutorial(false);
  }

  const location = useLocation();
  const [showSaved, setShowSaved] = useState(Boolean((location.state as { saved?: boolean } | null)?.saved));

  useEffect(() => {
    if (!showSaved) return;
    navigate('.', { replace: true, state: null }); // 保存直後の状態をhistoryから消す
    const t = setTimeout(() => setShowSaved(false), 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleToggleMed(medId: string, time: string, taken: boolean) {
    await setTaken(today, medId, time, !taken);
  }

  const recordsByDate = new Map((monthRecords ?? []).map((r) => [r.date, r]));
  const periodDates = new Set(
    (monthRecords ?? []).filter((r) => r.period === 'yes' || r.period === 'spotting').map((r) => r.date),
  );
  const memoDates = new Set((monthRecords ?? []).filter((r) => r.memo.length > 0).map((r) => r.date));
  const symptomsByDate = new Map<string, SymptomKey[]>(
    (monthRecords ?? []).filter((r) => r.symptoms.length > 0).map((r) => [r.date, r.symptoms]),
  );
  const maintenanceDates = new Set(
    (monthRecords ?? []).filter((r) => r.maintenance.length > 0).map((r) => r.date),
  );
  const predictedPeriodDate = periodHistoryRecords
    ? resolveNextPeriodStart(
        periodHistoryRecords,
        settings?.cycleLastPeriodStart ?? null,
        settings?.cycleAverageDays ?? null,
        today,
      )
    : null;
  const fertileWindow = fertileWindowFrom(predictedPeriodDate);
  const dayNumbers = dayNumberRecords ? periodDayNumbers(dayNumberRecords) : new Map<string, number>();

  const medRows = (medications ?? [])
    .filter((m) => m.enabled)
    .flatMap((m) => m.times.map((time) => ({ medId: m.id, medName: m.name, time })))
    .sort((a, b) => a.time.localeCompare(b.time));

  const takenMap = new Map((logs ?? []).map((l) => [`${l.medId}_${l.time}`, l.taken]));

  return (
    <div>
      {showSaved && (
        <div
          role="status"
          className="card"
          style={{ background: 'var(--color-accent-soft)', borderColor: 'var(--color-accent)', color: 'var(--color-accent)' }}
        >
          記録を保存しました
        </div>
      )}
      {showConsultAdvisory && (
        <div className="card" style={{ borderColor: 'var(--color-danger)' }} role="status">
          <p style={{ margin: 0, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <svg aria-hidden="true" style={{ width: 18, height: 18, flexShrink: 0, marginTop: 2, stroke: 'var(--color-danger)', fill: 'none' }}>
              <use href="/icons.svg#icon-warning" />
            </svg>
            <span>
              出血の多い状態や重い症状が続いています。気になる場合は医療機関への受診をご検討ください。
            </span>
          </p>
        </div>
      )}
      <p className="notice" style={{ marginTop: 0 }}>{formatDateJa(today)}</p>
      <h2 style={{ fontSize: 18, marginTop: 0, marginBottom: 16 }}>今日の調子はいかがですか?</h2>

      <Link to="/record" className="btn btn-primary" style={{ width: '100%', marginBottom: 20 }}>
        今日の記録をつける
      </Link>

      <section className="card">
        <h3 style={{ marginTop: 0, fontSize: 14 }}>今日の服薬</h3>
        {medRows.length === 0 ? (
          <p className="notice" style={{ margin: 0 }}>
            服薬リマインダーは登録されていません。<Link to="/settings">設定で追加</Link>できます。
          </p>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {medRows.map((row) => {
              const key = `${row.medId}_${row.time}`;
              const taken = takenMap.get(key) ?? false;
              return (
                <li key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={taken}
                      onChange={() => handleToggleMed(row.medId, row.time, taken)}
                      style={{ width: 20, height: 20 }}
                    />
                    <span>{row.time}</span>
                    <span>{row.medName}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card">
        <h3 style={{ marginTop: 0, fontSize: 14 }}>カレンダー</h3>
        <p className="notice" style={{ marginTop: 0 }}>
          日付をタップすると、その日の記録内容を確認できます。
        </p>
        <PeriodCalendar
          month={calendarMonth}
          today={today}
          periodDates={periodDates}
          periodDayNumbers={dayNumbers}
          predictedPeriodDate={predictedPeriodDate}
          fertileWindow={fertileWindow}
          memoDates={memoDates}
          symptomsByDate={symptomsByDate}
          maintenanceDates={maintenanceDates}
          onSelectDate={(date) => setSummaryDate(date)}
          onChangeMonth={setCalendarMonth}
        />
      </section>

      <Link
        to="/breathe"
        className="card"
        style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'var(--color-ink)' }}
      >
        <svg aria-hidden="true" style={{ width: 24, height: 24, stroke: 'var(--color-accent)', fill: 'none', flexShrink: 0 }}>
          <use href="/icons.svg#icon-breathe" />
        </svg>
        <span>1分間の呼吸ガイドで、ひと休みしませんか?</span>
      </Link>

      <p className="notice">
        このアプリは記録のためのもので、診断はしません。気になる症状は医療機関へご相談ください。
      </p>

      {showTutorial && <TutorialModal onClose={closeTutorial} />}

      {summaryDate && (
        <DaySummaryModal
          date={summaryDate}
          record={recordsByDate.get(summaryDate)}
          onClose={() => setSummaryDate(null)}
          onEdit={() => navigate(`/record?date=${summaryDate}`)}
        />
      )}
    </div>
  );
}
