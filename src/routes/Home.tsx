import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DayDetailPanel } from '../components/DayDetailPanel';
import { PeriodCalendar } from '../components/PeriodCalendar';
import { TutorialModal } from '../components/TutorialModal';
import { addDays, endOfMonth, startOfMonth, todayStr } from '../lib/date';
import { hasSeenTutorial, markTutorialSeen } from '../lib/tutorialSeen';
import { getRecord, getRecordsInRange } from '../db/records';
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
  const settings = useLiveQuery(() => getSettings(), []);

  const [calendarMonth, setCalendarMonth] = useState(startOfMonth(today));
  const [selectedDate, setSelectedDate] = useState(today);
  const monthRecords = useLiveQuery(
    () => getRecordsInRange(startOfMonth(calendarMonth), endOfMonth(calendarMonth)),
    [calendarMonth],
  );
  const selectedRecord = useLiveQuery(() => getRecord(selectedDate), [selectedDate]);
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {showSaved && (
        <div
          role="status"
          className="card"
          style={{
            background: 'var(--color-accent-soft)',
            borderColor: 'var(--color-accent)',
            color: 'var(--color-accent)',
            flexShrink: 0,
            padding: 10,
            marginBottom: 6,
          }}
        >
          記録を保存しました
        </div>
      )}
      {showConsultAdvisory && (
        <div className="card" style={{ borderColor: 'var(--color-danger)', flexShrink: 0, padding: 10, marginBottom: 6 }} role="status">
          <p style={{ margin: 0, display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13 }}>
            <svg aria-hidden="true" style={{ width: 16, height: 16, flexShrink: 0, marginTop: 2, stroke: 'var(--color-danger)', fill: 'none' }}>
              <use href="/icons.svg#icon-warning" />
            </svg>
            <span>
              出血の多い状態や重い症状が続いています。気になる場合は医療機関への受診をご検討ください。
            </span>
          </p>
        </div>
      )}

      <div style={{ flex: 1, minHeight: 0 }}>
        <PeriodCalendar
          month={calendarMonth}
          today={today}
          selectedDate={selectedDate}
          periodDates={periodDates}
          periodDayNumbers={dayNumbers}
          predictedPeriodDate={predictedPeriodDate}
          fertileWindow={fertileWindow}
          memoDates={memoDates}
          symptomsByDate={symptomsByDate}
          maintenanceDates={maintenanceDates}
          onSelectDate={(date) => setSelectedDate(date)}
          onChangeMonth={setCalendarMonth}
        />
      </div>

      <DayDetailPanel
        date={selectedDate}
        record={selectedRecord}
        onEdit={() => navigate(`/record?date=${selectedDate}`)}
      />

      <p className="notice" style={{ margin: 0, flexShrink: 0 }}>
        マス目の文字は選んだ症状の一文字目です。○は妊娠しやすい期間、★は備考あり、●はメンテナンスの記録です。予定日・期間はこれまでの記録からの目安で、診断や断定ではありません。
      </p>

      {showTutorial && <TutorialModal onClose={closeTutorial} />}
    </div>
  );
}
