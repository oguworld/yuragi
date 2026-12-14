import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BarChart, type BarChartDatum } from '../components/BarChart';
import { TutorialModal } from '../components/TutorialModal';
import { addDays, formatDateJa, startOfWeek, todayStr } from '../lib/date';
import { hasSeenTutorial, markTutorialSeen } from '../lib/tutorialSeen';
import { getLogsForDate, listMedications, setTaken } from '../db/medications';
import { getRecord, getRecordsInRange, incrementCount } from '../db/records';
import { SYMPTOM_KEYS } from '../db/types';
import { hasConsecutiveHeavyFlow, hasConsecutiveSevereSymptom } from '../report/aggregate';

const CONSULT_ADVISORY_WINDOW_DAYS = 14;

const QUICK_FIELDS = [
  { field: 'hotflashCount', label: 'ホットフラッシュ', icon: 'icon-hotflash' },
  { field: 'headacheCount', label: '頭痛', icon: 'icon-headache' },
  { field: 'palpitationCount', label: '動悸', icon: 'icon-palpitation' },
] as const;

type QuickField = (typeof QUICK_FIELDS)[number]['field'];

const WEEKDAY_SHORT = ['月', '火', '水', '木', '金', '土', '日'];

export function Home() {
  const today = todayStr();
  const record = useLiveQuery(() => getRecord(today), [today]);
  const medications = useLiveQuery(() => listMedications(), []);
  const logs = useLiveQuery(() => getLogsForDate(today), [today]);
  const weekStart = startOfWeek(today);
  const weekRecords = useLiveQuery(
    () => getRecordsInRange(weekStart, addDays(weekStart, 6)),
    [weekStart],
  );

  const advisoryWindowStart = addDays(today, -(CONSULT_ADVISORY_WINDOW_DAYS - 1));
  const recentRecords = useLiveQuery(
    () => getRecordsInRange(advisoryWindowStart, today),
    [advisoryWindowStart, today],
  );
  const showConsultAdvisory = Boolean(
    recentRecords &&
      (hasConsecutiveHeavyFlow(recentRecords) ||
        SYMPTOM_KEYS.some((key) => hasConsecutiveSevereSymptom(recentRecords, key))),
  );

  const [showTutorial, setShowTutorial] = useState(() => !hasSeenTutorial());

  function closeTutorial() {
    markTutorialSeen();
    setShowTutorial(false);
  }

  const [undoField, setUndoField] = useState<QuickField | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const location = useLocation();
  const navigate = useNavigate();
  const [showSaved, setShowSaved] = useState(Boolean((location.state as { saved?: boolean } | null)?.saved));

  useEffect(() => {
    if (!showSaved) return;
    navigate('.', { replace: true, state: null }); // 保存直後の状態をhistoryから消す
    const t = setTimeout(() => setShowSaved(false), 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleTap(field: QuickField) {
    await incrementCount(today, field, 1);
    setUndoField(field);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndoField(null), 5000);
  }

  async function handleUndo(field: QuickField) {
    clearTimeout(undoTimer.current);
    setUndoField(null);
    await incrementCount(today, field, -1);
  }

  async function handleToggleMed(medId: string, time: string, taken: boolean) {
    await setTaken(today, medId, time, !taken);
  }

  const countByDate = new Map((weekRecords ?? []).map((r) => [r.date, r.hotflashCount]));
  const weekChartData: BarChartDatum[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    return {
      label: WEEKDAY_SHORT[i],
      value: countByDate.get(date) ?? 0,
      highlight: date === today,
    };
  });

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
        <h3 style={{ marginTop: 0, fontSize: 14 }}>ワンタップ記録</h3>
        <div style={{ display: 'flex', gap: 10 }}>
          {QUICK_FIELDS.map(({ field, label, icon }) => (
            <div key={field} style={{ flex: 1, textAlign: 'center' }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%', flexDirection: 'column', height: 72, gap: 2 }}
                onClick={() => handleTap(field)}
                aria-label={`${label}を記録`}
              >
                <svg aria-hidden="true" style={{ width: 24, height: 24, stroke: 'currentColor', fill: 'none' }}>
                  <use href={`/icons.svg#${icon}`} />
                </svg>
                <span style={{ fontSize: 11 }}>{label}</span>
              </button>
              <p style={{ margin: '6px 0 0', fontSize: 13 }}>
                {record ? record[field] ?? 0 : 0}回
              </p>
              {undoField === field && (
                <button
                  type="button"
                  onClick={() => handleUndo(field)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-accent)',
                    fontSize: 11,
                    textDecoration: 'underline',
                    cursor: 'pointer',
                  }}
                >
                  元に戻す
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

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
        <h3 style={{ marginTop: 0, fontSize: 14 }}>今週のホットフラッシュ</h3>
        <BarChart data={weekChartData} ariaLabel={`今週のホットフラッシュ回数: ${weekChartData.map((d) => `${d.label}曜日${d.value}回`).join('、')}`} />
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
    </div>
  );
}
