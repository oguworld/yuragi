import type { DailyRecord } from '../db/types';
import { FLOW_LABELS, MAINTENANCE_LABELS, SEVERITY_LABELS, SYMPTOM_KEYS, SYMPTOM_LABELS, type Severity } from '../db/types';
import { formatDateJa } from '../lib/date';

const MOOD_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'つらい',
  2: 'いまいち',
  3: 'ふつう',
  4: '良い',
  5: 'とても良い',
};

interface DaySummaryModalProps {
  date: string;
  record: DailyRecord | undefined;
  onClose: () => void;
  onEdit: () => void;
}

export function DaySummaryModal({ date, record, onClose, onEdit }: DaySummaryModalProps) {
  const symptomRows = SYMPTOM_KEYS.filter((key) => record?.symptoms[key] !== undefined).map((key) => ({
    label: SYMPTOM_LABELS[key],
    severity: record!.symptoms[key] as Severity,
  }));
  const maintenanceLabels = (record?.maintenance ?? []).map((key) => MAINTENANCE_LABELS[key]);
  const hasPeriod = record?.period === 'yes' || record?.period === 'spotting';
  const hasAnything =
    symptomRows.length > 0 ||
    maintenanceLabels.length > 0 ||
    hasPeriod ||
    (record?.discharge ?? null) !== null ||
    (record?.mood ?? null) !== null ||
    Boolean(record?.memo);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={`${formatDateJa(date)}の記録`}>
      <div className="card modal-card">
        <h2 style={{ marginTop: 0, fontSize: 16 }}>{formatDateJa(date)}</h2>

        {!hasAnything ? (
          <p className="notice">まだ記録がありません。</p>
        ) : (
          <div style={{ fontSize: 14 }}>
            {symptomRows.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <strong style={{ fontSize: 13 }}>症状</strong>
                <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                  {symptomRows.map((row) => (
                    <li key={row.label}>
                      {row.label}: {SEVERITY_LABELS[row.severity]}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {hasPeriod && (
              <p style={{ margin: '0 0 6px' }}>
                月経: {record?.period === 'yes' ? 'あり' : '不正出血'}
                {record?.flow !== null && record?.flow !== undefined ? `(出血量: ${FLOW_LABELS[record.flow]})` : ''}
              </p>
            )}
            {record?.discharge !== null && record?.discharge !== undefined && (
              <p style={{ margin: '0 0 6px' }}>おりもの: {FLOW_LABELS[record.discharge]}</p>
            )}
            {record?.mood !== null && record?.mood !== undefined && (
              <p style={{ margin: '0 0 6px' }}>気分: {MOOD_LABELS[record.mood]}</p>
            )}

            {maintenanceLabels.length > 0 && (
              <p style={{ margin: '0 0 6px' }}>メンテナンス: {maintenanceLabels.join('、')}</p>
            )}

            {record?.memo && (
              <div style={{ marginTop: 10 }}>
                <strong style={{ fontSize: 13 }}>備考</strong>
                <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{record.memo}</p>
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            閉じる
          </button>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={onEdit}>
            編集する
          </button>
        </div>
      </div>
    </div>
  );
}
