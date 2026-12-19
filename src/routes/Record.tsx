import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate, useSearchParams } from 'react-router-dom';
import { MoodStamps } from '../components/MoodStamps';
import { getLogsForDate, listMedications, setTaken } from '../db/medications';
import { getRecord, patchRecord } from '../db/records';
import type { DailyRecord, MaintenanceKey, SymptomKey } from '../db/types';
import { MAINTENANCE_KEYS, MAINTENANCE_LABELS, SYMPTOM_KEYS, SYMPTOM_LABELS } from '../db/types';
import { formatDateJa, todayStr } from '../lib/date';

type FormState = Omit<DailyRecord, 'updatedAt'>;

const PERIOD_OPTIONS = [
  { value: 'yes' as const, label: 'あり' },
  { value: 'no' as const, label: 'なし' },
  { value: 'spotting' as const, label: '不正出血' },
];

const FLOW_OPTIONS = [
  { value: 1 as const, label: '少ない' },
  { value: 2 as const, label: '普通' },
  { value: 3 as const, label: '多い' },
];

const DISCHARGE_OPTIONS = [
  { value: 0 as const, label: 'なし' },
  { value: 1 as const, label: '少ない' },
  { value: 2 as const, label: '普通' },
  { value: 3 as const, label: '多い' },
];

export function Record() {
  const [searchParams] = useSearchParams();
  const date = searchParams.get('date') ?? todayStr();
  const navigate = useNavigate();

  const today = todayStr();
  const medications = useLiveQuery(() => listMedications(), []);
  const logs = useLiveQuery(() => getLogsForDate(today), [today]);

  const [form, setForm] = useState<FormState | null>(null);
  // 「備考を選ぶと自由に打ち込める」ようにするためのUI状態(保存データ自体ではない)。
  // 既にメモが入っている日を開いた場合は、最初から入力欄を出しておく。
  const [showMemo, setShowMemo] = useState(false);
  // 離脱確認(useBlocker/beforeunload)はReactのstateではなくrefで持つ。
  // setState直後に即navigate()するhandleSaveのようなケースで、再描画が
  // 間に合わずuseBlockerのpredicateが古いdirty値を見てしまう(保存した
  // のに確認ダイアログが出てしまう)レースコンディションを避けるため。
  const dirtyRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    getRecord(date).then((rec) => {
      if (cancelled) return;
      const { updatedAt: _updatedAt, ...rest } = rec;
      setForm(rest);
      setShowMemo(rec.memo.length > 0);
      dirtyRef.current = false;
    });
    return () => {
      cancelled = true;
    };
  }, [date]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirtyRef.current && currentLocation.pathname !== nextLocation.pathname,
  );

  if (!form) return null;

  const medRows = (medications ?? [])
    .filter((m) => m.enabled)
    .flatMap((m) => m.times.map((time) => ({ medId: m.id, medName: m.name, time })))
    .sort((a, b) => a.time.localeCompare(b.time));
  const takenMap = new Map((logs ?? []).map((l) => [`${l.medId}_${l.time}`, l.taken]));

  function update(patch: Partial<FormState>) {
    setForm((prev) => (prev ? { ...prev, ...patch } : prev));
    dirtyRef.current = true;
  }

  function toggleSymptom(key: SymptomKey) {
    setForm((prev) => {
      if (!prev) return prev;
      const symptoms = prev.symptoms.includes(key)
        ? prev.symptoms.filter((k) => k !== key)
        : [...prev.symptoms, key];
      return { ...prev, symptoms };
    });
    dirtyRef.current = true;
  }

  function toggleMaintenance(key: MaintenanceKey) {
    setForm((prev) => {
      if (!prev) return prev;
      const maintenance = prev.maintenance.includes(key)
        ? prev.maintenance.filter((k) => k !== key)
        : [...prev.maintenance, key];
      return { ...prev, maintenance };
    });
    dirtyRef.current = true;
  }

  async function handleToggleMed(medId: string, time: string, taken: boolean) {
    await setTaken(today, medId, time, !taken);
  }

  async function handleSave() {
    if (!form) return;
    await patchRecord(date, form);
    dirtyRef.current = false;
    navigate('/', { state: { saved: true } });
  }

  return (
    <div>
      <p className="notice" style={{ marginTop: 0 }}>{formatDateJa(date)}の記録</p>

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

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>症状</h2>
        <p className="notice" style={{ marginTop: 0 }}>あてはまるものをタップしてください(複数選択可)</p>
        <div role="group" aria-label="症状" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {SYMPTOM_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={form.symptoms.includes(key)}
              onClick={() => toggleSymptom(key)}
            >
              {SYMPTOM_LABELS[key]}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>月経</h2>
        <div role="group" aria-label="月経" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className="chip"
              aria-pressed={form.period === opt.value}
              onClick={() =>
                update({
                  period: form.period === opt.value ? null : opt.value,
                  flow: opt.value === 'yes' ? form.flow : null,
                })
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
        {form.period === 'yes' && (
          <div role="group" aria-label="出血量" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {FLOW_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className="chip"
                aria-pressed={form.flow === opt.value}
                onClick={() => update({ flow: form.flow === opt.value ? null : opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>おりもの</h2>
        <div role="group" aria-label="おりもの" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {DISCHARGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className="chip"
              aria-pressed={form.discharge === opt.value}
              onClick={() => update({ discharge: form.discharge === opt.value ? null : opt.value })}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>今日の気分</h2>
        <MoodStamps value={form.mood} onChange={(v) => update({ mood: v })} />
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>メンテナンス</h2>
        <div role="group" aria-label="メンテナンス" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {MAINTENANCE_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={form.maintenance.includes(key)}
              onClick={() => toggleMaintenance(key)}
            >
              {MAINTENANCE_LABELS[key]}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>備考</h2>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36 }}>
          <input
            type="checkbox"
            checked={showMemo}
            onChange={(e) => {
              setShowMemo(e.target.checked);
              if (!e.target.checked) update({ memo: '' });
            }}
          />
          備考を書く
        </label>
        {showMemo && (
          <>
            <textarea
              id="memo"
              aria-label="備考"
              value={form.memo}
              maxLength={500}
              rows={3}
              style={{
                width: '100%',
                fontSize: 16,
                fontFamily: 'inherit',
                padding: 10,
                marginTop: 8,
                borderRadius: 'var(--radius-button)',
                border: '1px solid var(--color-line)',
                resize: 'vertical',
              }}
              onChange={(e) => update({ memo: e.target.value })}
            />
            <p className="notice" style={{ textAlign: 'right', margin: '4px 0 0' }}>{form.memo.length}/500</p>
          </>
        )}
      </section>

      <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={handleSave}>
        保存する
      </button>

      {blocker.state === 'blocked' && (
        <div className="modal-overlay" role="alertdialog" aria-label="未保存の変更があります">
          <div className="card modal-card">
            <p style={{ marginTop: 0 }}>保存されていない変更があります。このまま離れますか?</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-secondary" onClick={() => blocker.reset?.()}>
                記録を続ける
              </button>
              <button type="button" className="btn btn-danger" onClick={() => blocker.proceed?.()}>
                このまま離れる
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
