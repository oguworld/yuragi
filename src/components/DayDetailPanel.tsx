import type { DailyRecord } from '../db/types';
import { FLOW_LABELS, MAINTENANCE_LABELS, SYMPTOM_LABELS } from '../db/types';
import { formatDateJa } from '../lib/date';

const MOOD_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'つらい',
  2: 'いまいち',
  3: 'ふつう',
  4: '良い',
  5: 'とても良い',
};

interface DayDetailPanelProps {
  date: string;
  record: DailyRecord | undefined;
  onEdit: () => void;
}

export function DayDetailPanel({ date, record, onEdit }: DayDetailPanelProps) {
  const symptomLabels = (record?.symptoms ?? []).map((key) => SYMPTOM_LABELS[key]);
  const maintenanceLabels = (record?.maintenance ?? []).map((key) => MAINTENANCE_LABELS[key]);
  const hasPeriod = record?.period === 'yes' || record?.period === 'spotting';
  const hasAnything =
    symptomLabels.length > 0 ||
    maintenanceLabels.length > 0 ||
    hasPeriod ||
    (record?.discharge ?? null) !== null ||
    (record?.mood ?? null) !== null ||
    Boolean(record?.memo);

  return (
    <section className="card" style={{ flexShrink: 0, padding: 10, marginBottom: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 14 }}>{formatDateJa(date)}</h2>
        <button type="button" className="btn btn-primary" style={{ minHeight: 32, padding: '0 14px', fontSize: 13 }} onClick={onEdit}>
          {hasAnything ? '編集する' : '記録する'}
        </button>
      </div>

      {!hasAnything ? (
        <p className="notice" style={{ margin: '6px 0 0' }}>まだ記録がありません。</p>
      ) : (
        <div style={{ fontSize: 13, marginTop: 6, maxHeight: '13vh', overflowY: 'auto' }}>
          {symptomLabels.length > 0 && <p style={{ margin: '0 0 4px' }}>症状: {symptomLabels.join('、')}</p>}
          {hasPeriod && (
            <p style={{ margin: '0 0 4px' }}>
              月経: {record?.period === 'yes' ? 'あり' : '不正出血'}
              {record?.flow !== null && record?.flow !== undefined ? `(出血量: ${FLOW_LABELS[record.flow]})` : ''}
            </p>
          )}
          {record?.discharge !== null && record?.discharge !== undefined && (
            <p style={{ margin: '0 0 4px' }}>おりもの: {FLOW_LABELS[record.discharge]}</p>
          )}
          {record?.mood !== null && record?.mood !== undefined && <p style={{ margin: '0 0 4px' }}>気分: {MOOD_LABELS[record.mood]}</p>}
          {maintenanceLabels.length > 0 && <p style={{ margin: '0 0 4px' }}>メンテナンス: {maintenanceLabels.join('、')}</p>}
          {record?.memo && <p style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{record.memo}</p>}
        </div>
      )}
    </section>
  );
}
