import { useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate, useSearchParams } from 'react-router-dom';
import { MoodStamps } from '../components/MoodStamps';
import { SeverityPicker } from '../components/SeverityPicker';
import { getRecord, patchRecord } from '../db/records';
import type { DailyRecord, Severity, SymptomKey } from '../db/types';
import { SYMPTOM_KEYS, SYMPTOM_LABELS } from '../db/types';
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

export function Record() {
  const [searchParams] = useSearchParams();
  const date = searchParams.get('date') ?? todayStr();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState | null>(null);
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

  function update(patch: Partial<FormState>) {
    setForm((prev) => (prev ? { ...prev, ...patch } : prev));
    dirtyRef.current = true;
  }

  function updateSymptom(key: SymptomKey, value: Severity | undefined) {
    setForm((prev) => {
      if (!prev) return prev;
      const symptoms = { ...prev.symptoms };
      if (value === undefined) delete symptoms[key];
      else symptoms[key] = value;
      return { ...prev, symptoms };
    });
    dirtyRef.current = true;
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
        <h2 style={{ marginTop: 0, fontSize: 14 }}>症状</h2>
        {SYMPTOM_KEYS.map((key) => (
          <SeverityPicker
            key={key}
            label={SYMPTOM_LABELS[key]}
            value={form.symptoms[key]}
            onChange={(v) => updateSymptom(key, v)}
          />
        ))}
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
        <h2 style={{ marginTop: 0, fontSize: 14 }}>今日の気分</h2>
        <MoodStamps value={form.mood} onChange={(v) => update({ mood: v })} />
        <label htmlFor="memo" style={{ display: 'block', margin: '16px 0 6px', fontWeight: 700 }}>
          ひとことメモ(任意)
        </label>
        <textarea
          id="memo"
          value={form.memo}
          maxLength={500}
          rows={3}
          style={{
            width: '100%',
            fontSize: 16,
            fontFamily: 'inherit',
            padding: 10,
            borderRadius: 'var(--radius-button)',
            border: '1px solid var(--color-line)',
            resize: 'vertical',
          }}
          onChange={(e) => update({ memo: e.target.value })}
        />
        <p className="notice" style={{ textAlign: 'right', margin: '4px 0 0' }}>{form.memo.length}/500</p>
      </section>

      <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={handleSave}>
        保存する
      </button>

      {blocker.state === 'blocked' && (
        <div
          role="alertdialog"
          aria-label="未保存の変更があります"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
          }}
        >
          <div className="card" style={{ maxWidth: 320, margin: 16 }}>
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
