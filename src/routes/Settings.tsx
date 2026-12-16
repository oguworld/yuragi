import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TutorialModal } from '../components/TutorialModal';
import { APP_NAME, APP_VERSION } from '../config/app';
import { URGENT_MEDICAL_SIGNS } from '../config/medicalSigns';
import { deleteAllData, exportBackup, importBackup, isBackupPayload } from '../db/backup';
import { addMedication, deleteMedication, listMedications, updateMedication } from '../db/medications';
import { getSettings, patchSettings } from '../db/settings';
import type { Medication } from '../db/types';
import { MAX_CYCLE_DAYS, MIN_CYCLE_DAYS } from '../report/periodPrediction';

type FormState = { id: string | 'new'; name: string; times: string[] };

function formatDateTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function Settings() {
  const navigate = useNavigate();
  const medications = useLiveQuery(() => listMedications(), []);
  const settings = useLiveQuery(() => getSettings(), []);

  const [form, setForm] = useState<FormState | null>(null);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 平均周期日数は入力途中の文字列をいったんローカルで保持し、
  // 確定(blur)時にだけ範囲に収めてDBへ保存する(1文字ごとに丸めるとカクつくため)。
  // DB側の値が変わった(読み込み完了・バックアップ復元等)ときだけレンダー中に同期する
  const [cycleDaysText, setCycleDaysText] = useState('');
  const [syncedCycleAverageDays, setSyncedCycleAverageDays] = useState<number | null>(null);
  if (settings && settings.cycleAverageDays !== syncedCycleAverageDays) {
    setSyncedCycleAverageDays(settings.cycleAverageDays);
    setCycleDaysText(settings.cycleAverageDays?.toString() ?? '');
  }

  if (!medications || !settings) return null;

  function openNewForm() {
    setForm({ id: 'new', name: '', times: ['08:00'] });
  }

  function openEditForm(med: Medication) {
    setForm({ id: med.id, name: med.name, times: [...med.times] });
  }

  async function handleSubmitForm() {
    if (!form) return;
    const name = form.name.trim();
    const times = form.times.filter((t) => t);
    if (!name || times.length === 0) return;
    if (form.id === 'new') {
      await addMedication({ name, times });
    } else {
      await updateMedication(form.id, { name, times });
    }
    setForm(null);
  }

  async function handleDeleteMedication(med: Medication) {
    if (window.confirm(`「${med.name}」を削除しますか?この薬の服薬記録も削除されます。`)) {
      await deleteMedication(med.id);
    }
  }

  async function handleChangeCycleLastStart(value: string) {
    await patchSettings({ cycleLastPeriodStart: value || null });
  }

  async function handleCommitCycleAverageDays(value: string) {
    if (!value) {
      await patchSettings({ cycleAverageDays: null });
      return;
    }
    const days = Math.min(MAX_CYCLE_DAYS, Math.max(MIN_CYCLE_DAYS, Number(value)));
    await patchSettings({ cycleAverageDays: days });
  }

  async function handleToggleNotify(checked: boolean) {
    if (checked) {
      if ('Notification' in window && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {
          // 許可が得られなくても設定自体は保存する(ホームの服薬チェックで代替できるため)
        }
      }
      await patchSettings({ reminderTime: settings?.reminderTime ?? '20:00' });
    } else {
      await patchSettings({ reminderTime: null });
    }
  }

  async function handleExportBackup() {
    const payload = await exportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${APP_NAME}_バックアップ_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    await patchSettings({ lastBackupAt: Date.now() });
    setBackupMessage('バックアップを書き出しました');
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const json: unknown = JSON.parse(text);
      if (!isBackupPayload(json)) {
        setBackupMessage('このファイルはバックアップ形式として認識できませんでした');
        return;
      }
      if (!window.confirm('読み込むと現在のデータは上書きされます。続けますか?')) return;
      await importBackup(json);
      setBackupMessage('バックアップを読み込みました');
    } catch {
      setBackupMessage('読み込みに失敗しました。ファイルを確認してください');
    }
  }

  async function handleConfirmDeleteAll() {
    await deleteAllData();
    setDeleteStep(0);
    navigate('/consent', { replace: true });
  }

  return (
    <div>
      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>アプリの使い方</h2>
        <p className="notice" style={{ marginTop: 0 }}>
          各メニューの使い方を短いガイドで確認できます。
        </p>
        <button type="button" className="btn btn-secondary" style={{ width: '100%' }} onClick={() => setShowTutorial(true)}>
          使い方ガイドを見る
        </button>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>服薬リマインダー</h2>
        {medications.length === 0 && <p className="notice" style={{ marginTop: 0 }}>登録されている薬はありません</p>}
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {medications.map((med) => (
            <li
              key={med.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                minHeight: 44,
                borderBottom: '1px solid var(--color-line)',
                padding: '6px 0',
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <input
                  type="checkbox"
                  checked={med.enabled}
                  aria-label={`${med.name}を有効にする`}
                  onChange={() => updateMedication(med.id, { enabled: !med.enabled })}
                  style={{ width: 20, height: 20 }}
                />
              </label>
              <div style={{ flex: 1 }}>
                <div>{med.name}</div>
                <div className="notice">{med.times.join('、')}</div>
              </div>
              <button type="button" className="btn btn-secondary" style={{ minHeight: 36, padding: '0 12px' }} onClick={() => openEditForm(med)}>
                編集
              </button>
              <button type="button" className="btn btn-danger" style={{ minHeight: 36, padding: '0 12px' }} onClick={() => handleDeleteMedication(med)}>
                削除
              </button>
            </li>
          ))}
        </ul>

        {form ? (
          <div style={{ marginTop: 12 }}>
            <label style={{ display: 'block', marginBottom: 8 }}>
              薬名
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                style={{ display: 'block', width: '100%', fontSize: 16, padding: 8, marginTop: 4, borderRadius: 'var(--radius-button)', border: '1px solid var(--color-line)' }}
              />
            </label>
            <p style={{ margin: '0 0 4px' }}>服用時刻</p>
            {form.times.map((time, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => {
                    const times = [...form.times];
                    times[i] = e.target.value;
                    setForm({ ...form, times });
                  }}
                  style={{ fontSize: 16, padding: 6 }}
                />
                {form.times.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ minHeight: 32, padding: '0 10px' }}
                    onClick={() => setForm({ ...form, times: form.times.filter((_, idx) => idx !== i) })}
                  >
                    削除
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginBottom: 12 }}
              onClick={() => setForm({ ...form, times: [...form.times, '08:00'] })}
            >
              時刻を追加
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleSubmitForm}>
                保存する
              </button>
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setForm(null)}>
                キャンセル
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-secondary" style={{ width: '100%', marginTop: 8 }} onClick={openNewForm}>
            薬を追加
          </button>
        )}
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>周期の設定</h2>
        <p className="notice" style={{ marginTop: 0 }}>
          記録から3周期分(月経開始日が3回)そろうまでは、ここで入力した前回の月経開始日と平均周期日数から次回の月経予定日・妊娠しやすい期間を見積もります。記録が3周期分そろうと、以降は記録から自動で計算します。
        </p>
        <label style={{ display: 'block', marginBottom: 8 }}>
          前回の月経開始日
          <input
            type="date"
            value={settings.cycleLastPeriodStart ?? ''}
            onChange={(e) => handleChangeCycleLastStart(e.target.value)}
            style={{ display: 'block', fontSize: 16, padding: 8, marginTop: 4, borderRadius: 'var(--radius-button)', border: '1px solid var(--color-line)' }}
          />
        </label>
        <label style={{ display: 'block' }}>
          平均周期日数
          <input
            type="number"
            inputMode="numeric"
            min={MIN_CYCLE_DAYS}
            max={MAX_CYCLE_DAYS}
            value={cycleDaysText}
            onChange={(e) => setCycleDaysText(e.target.value)}
            onBlur={(e) => handleCommitCycleAverageDays(e.target.value)}
            style={{ display: 'block', width: 100, fontSize: 16, padding: 8, marginTop: 4, borderRadius: 'var(--radius-button)', border: '1px solid var(--color-line)' }}
          />
        </label>
        <p className="notice" style={{ marginBottom: 0 }}>
          {MIN_CYCLE_DAYS}〜{MAX_CYCLE_DAYS}日の範囲で入力してください。
        </p>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>通知</h2>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
          <input
            type="checkbox"
            checked={settings.reminderTime !== null}
            onChange={(e) => handleToggleNotify(e.target.checked)}
          />
          記録のリマインドを受け取る
        </label>
        {settings.reminderTime !== null && (
          <>
            <label style={{ display: 'block', margin: '8px 0' }}>
              リマインド時刻{' '}
              <input
                type="time"
                value={settings.reminderTime}
                onChange={(e) => patchSettings({ reminderTime: e.target.value })}
                style={{ fontSize: 16, padding: 6 }}
              />
            </label>
            <div role="group" aria-label="通知の頻度" style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="chip"
                aria-pressed={settings.notifyFrequency === 'low'}
                onClick={() => patchSettings({ notifyFrequency: 'low' })}
              >
                控えめ
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={settings.notifyFrequency === 'normal'}
                onClick={() => patchSettings({ notifyFrequency: 'normal' })}
              >
                通常
              </button>
            </div>
          </>
        )}
        <p className="notice" style={{ marginBottom: 0 }}>
          ブラウザの通知が使えない場合は、ホーム画面の服薬チェックでも記録状況を確認できます。
        </p>
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: 14 }}>プライバシーとデータ</h2>
        <p style={{ marginTop: 0 }}>
          記録はこの端末のブラウザ内だけに保存され、サーバーには送信されません。ブラウザのデータを消去したり端末を変更すると記録は失われるため、定期的なバックアップをおすすめします。
        </p>
        <p className="notice">
          特にiPhone/iPadのSafariは、しばらく使わないとデータが自動的に消えることがあります。ブラウザの共有メニューから「ホーム画面に追加」しておくと消えにくくなります。
        </p>
        <p className="notice">
          同意日時: {settings.consentAcceptedAt ? formatDateTime(settings.consentAcceptedAt) : '未同意'}
        </p>
        {settings.lastBackupAt && (
          <p className="notice">最終バックアップ: {formatDateTime(settings.lastBackupAt)}</p>
        )}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          <button type="button" className="btn btn-secondary" onClick={handleExportBackup}>
            バックアップを書き出す
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
            バックアップを読み込む
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            style={{ display: 'none' }}
          />
        </div>
        {backupMessage && <p className="notice">{backupMessage}</p>}

        <button
          type="button"
          className="btn btn-danger"
          style={{ width: '100%', marginTop: 16 }}
          onClick={() => setDeleteStep(1)}
        >
          すべてのデータを削除
        </button>
      </section>

      <section className="card" style={{ borderColor: 'var(--color-danger)' }}>
        <h2 style={{ marginTop: 0, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg aria-hidden="true" style={{ width: 18, height: 18, stroke: 'var(--color-danger)', fill: 'none' }}>
            <use href="/icons.svg#icon-warning" />
          </svg>
          すぐ受診が必要なサイン
        </h2>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {URGENT_MEDICAL_SIGNS.map((sign) => (
            <li key={sign}>{sign}</li>
          ))}
        </ul>
        <p className="notice" style={{ marginBottom: 0 }}>
          これらに当てはまる場合は、記録を待たずに医療機関・救急へご相談ください。
        </p>
      </section>

      <p className="notice" style={{ textAlign: 'center' }}>
        {APP_NAME} バージョン {APP_VERSION}
      </p>

      {showTutorial && <TutorialModal onClose={() => setShowTutorial(false)} />}

      {deleteStep > 0 && (
        <div className="modal-overlay" role="alertdialog" aria-label="すべてのデータを削除">
          <div className="card modal-card">
            {deleteStep === 1 ? (
              <>
                <p style={{ marginTop: 0 }}>すべての記録・薬・設定が完全に削除されます。元に戻すことはできません。</p>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setDeleteStep(0)}>
                    キャンセル
                  </button>
                  <button type="button" className="btn btn-danger" onClick={() => setDeleteStep(2)}>
                    削除する
                  </button>
                </div>
              </>
            ) : (
              <>
                <p style={{ marginTop: 0 }}>本当によろしいですか?この操作は取り消せません。</p>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setDeleteStep(0)}>
                    キャンセル
                  </button>
                  <button type="button" className="btn btn-danger" onClick={handleConfirmDeleteAll}>
                    完全に削除する
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
