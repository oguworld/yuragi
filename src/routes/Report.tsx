import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { LineChart, type LineChartPoint } from '../components/LineChart';
import { getLogsInRange, listMedications } from '../db/medications';
import { getRecordsInRange } from '../db/records';
import { FLOW_LABELS, SEVERITY_LABELS, type Severity } from '../db/types';
import { APP_NAME } from '../config/app';
import { addDays, eachDateInRange, todayStr } from '../lib/date';
import { generateReportPdf, type ReportOptions } from '../report/pdf';
import { buildReportData } from '../report/reportData';

type RangeMode = 'month' | 'quarter' | 'custom';

export function Report() {
  const today = todayStr();
  const [rangeMode, setRangeMode] = useState<RangeMode>('month');
  const [customStart, setCustomStart] = useState(addDays(today, -29));
  const [customEnd, setCustomEnd] = useState(today);

  const [includeGraph, setIncludeGraph] = useState(true);
  const [includePeriod, setIncludePeriod] = useState(true);
  const [includeMedication, setIncludeMedication] = useState(true);
  const [includeSMI, setIncludeSMI] = useState(false);
  const [includeDoctorNotes, setIncludeDoctorNotes] = useState(false);
  const [doctorNotes, setDoctorNotes] = useState('');

  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startDate = rangeMode === 'month' ? addDays(today, -29) : rangeMode === 'quarter' ? addDays(today, -89) : customStart <= customEnd ? customStart : customEnd;
  const endDate = rangeMode === 'month' ? today : rangeMode === 'quarter' ? today : customStart <= customEnd ? customEnd : customStart;

  const records = useLiveQuery(() => getRecordsInRange(startDate, endDate), [startDate, endDate]);
  const medications = useLiveQuery(() => listMedications(), []);
  const logs = useLiveQuery(() => getLogsInRange(startDate, endDate), [startDate, endDate]);

  if (!records || !medications || !logs) return null;

  const reportData = buildReportData(records, medications, logs, startDate, endDate);
  const options: ReportOptions = {
    includeGraph,
    includePeriod,
    includeMedication,
    includeSMI,
    includeDoctorNotes,
    doctorNotes,
  };

  const trendByDate = new Map(reportData.trendPoints.map((p) => [p.date, p.value]));
  const chartData: LineChartPoint[] = eachDateInRange(startDate, endDate).map((date) => ({
    label: date.slice(5).replace('-', '/'),
    value: trendByDate.get(date) ?? null,
  }));

  async function handleCreatePdf() {
    setError(null);
    setIsWorking(true);
    try {
      const doc = await generateReportPdf(reportData, options, APP_NAME);
      doc.save(`${APP_NAME}_レポート_${startDate}_${endDate}.pdf`);
    } catch {
      setError('PDFの作成に失敗しました。もう一度お試しください。');
    } finally {
      setIsWorking(false);
    }
  }

  async function handleShareOrPrint() {
    setError(null);
    setIsWorking(true);
    try {
      const doc = await generateReportPdf(reportData, options, APP_NAME);
      const fileName = `${APP_NAME}_レポート_${startDate}_${endDate}.pdf`;
      const blob = doc.output('blob') as Blob;
      const file = new File([blob], fileName, { type: 'application/pdf' });
      const nav = navigator as Navigator & { canShare?: (data: { files: File[] }) => boolean };
      if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${APP_NAME} 記録レポート` });
      } else {
        window.print();
      }
    } catch {
      window.print();
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <div>
      <section className="card no-print">
        <h3 style={{ marginTop: 0, fontSize: 14 }}>期間</h3>
        <div role="group" aria-label="期間" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <button type="button" className="chip" aria-pressed={rangeMode === 'month'} onClick={() => setRangeMode('month')}>
            直近1か月
          </button>
          <button type="button" className="chip" aria-pressed={rangeMode === 'quarter'} onClick={() => setRangeMode('quarter')}>
            直近3か月
          </button>
          <button type="button" className="chip" aria-pressed={rangeMode === 'custom'} onClick={() => setRangeMode('custom')}>
            期間を指定
          </button>
        </div>
        {rangeMode === 'custom' && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <label>
              開始{' '}
              <input
                type="date"
                value={customStart}
                max={customEnd}
                onChange={(e) => setCustomStart(e.target.value)}
                style={{ fontSize: 16, padding: 6 }}
              />
            </label>
            <label>
              終了{' '}
              <input
                type="date"
                value={customEnd}
                max={today}
                onChange={(e) => setCustomEnd(e.target.value)}
                style={{ fontSize: 16, padding: 6 }}
              />
            </label>
          </div>
        )}
      </section>

      <section className="card no-print">
        <h3 style={{ marginTop: 0, fontSize: 14 }}>含める項目</h3>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36 }}>
          <input type="checkbox" checked={includeGraph} onChange={(e) => setIncludeGraph(e.target.checked)} />
          症状の推移グラフ
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36 }}>
          <input type="checkbox" checked={includePeriod} onChange={(e) => setIncludePeriod(e.target.checked)} />
          月経の記録
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36 }}>
          <input type="checkbox" checked={includeMedication} onChange={(e) => setIncludeMedication(e.target.checked)} />
          服薬の一覧
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36 }}>
          <input type="checkbox" checked={includeSMI} onChange={(e) => setIncludeSMI(e.target.checked)} />
          簡易更年期指数(項目のみ)
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36 }}>
          <input
            type="checkbox"
            checked={includeDoctorNotes}
            onChange={(e) => setIncludeDoctorNotes(e.target.checked)}
          />
          医師に聞きたいことメモ
        </label>
        {includeDoctorNotes && (
          <textarea
            value={doctorNotes}
            onChange={(e) => setDoctorNotes(e.target.value)}
            rows={3}
            placeholder="聞きたいことを自由に入力してください"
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
          />
        )}
      </section>

      <section className="card report-preview" style={{ background: 'var(--color-surface)' }}>
        <h3 style={{ marginTop: 0, fontSize: 14 }}>プレビュー</h3>
        <p className="notice" style={{ margin: '0 0 10px' }}>
          対象期間: {startDate} 〜 {endDate}
        </p>

        {includeGraph && (
          <>
            <LineChart data={chartData} ariaLabel={`症状の推移(その日の最大の重さ)、${startDate}から${endDate}`} />
            <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse', marginTop: 8 }}>
              <tbody>
                {reportData.symptomRows.map((row) => (
                  <tr key={row.key}>
                    <td style={{ padding: '2px 0' }}>{row.label}</td>
                    <td style={{ padding: '2px 0', textAlign: 'right' }}>
                      平均 {row.average !== null ? row.average.toFixed(1) : '-'} / 最大{' '}
                      {row.max !== null ? SEVERITY_LABELS[row.max] : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {includePeriod && (
          <div style={{ marginTop: 12 }}>
            <strong style={{ fontSize: 13 }}>月経の記録</strong>
            {reportData.periodRows.length === 0 ? (
              <p className="notice" style={{ margin: '4px 0' }}>期間内の記録はありません</p>
            ) : (
              <ul style={{ margin: '4px 0', paddingLeft: 18, fontSize: 12 }}>
                {reportData.periodRows.map((row) => (
                  <li key={row.date}>
                    {row.date}: {row.period === 'yes' ? 'あり' : '不正出血'}(出血量:{' '}
                    {row.flow !== null ? FLOW_LABELS[row.flow as Severity] : '-'})
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {includeMedication && (
          <div style={{ marginTop: 12 }}>
            <strong style={{ fontSize: 13 }}>服薬の一覧</strong>
            {reportData.medicationRows.length === 0 ? (
              <p className="notice" style={{ margin: '4px 0' }}>登録されている薬はありません</p>
            ) : (
              <ul style={{ margin: '4px 0', paddingLeft: 18, fontSize: 12 }}>
                {reportData.medicationRows.map((row) => (
                  <li key={row.medId}>
                    {row.name}({row.times.join('、')}): 服用率{' '}
                    {row.adherence !== null ? `${Math.round(row.adherence * 100)}%` : '-'}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {includeSMI && (
          <div style={{ marginTop: 12 }}>
            <strong style={{ fontSize: 13 }}>簡易更年期指数(SMI)</strong>
            <p className="notice" style={{ margin: '4px 0' }}>この項目の採点内容は今後追加予定です(監修医確認後)。</p>
          </div>
        )}

        {includeDoctorNotes && (
          <div style={{ marginTop: 12 }}>
            <strong style={{ fontSize: 13 }}>医師に聞きたいこと</strong>
            <p style={{ margin: '4px 0', whiteSpace: 'pre-wrap', fontSize: 12 }}>{doctorNotes || '(記入なし)'}</p>
          </div>
        )}

        <p className="notice" style={{ marginTop: 16 }}>
          この記録は診断を目的としたものではありません。医療上の判断は医療機関にご相談ください。
        </p>
      </section>

      <p className="notice no-print">作成は端末内で完結し、外部へは送信されません。</p>
      {error && <p style={{ color: 'var(--color-danger)' }}>{error}</p>}

      <div className="no-print" style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={isWorking} onClick={handleCreatePdf}>
          PDFを作成する
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ flex: 1 }}
          disabled={isWorking}
          onClick={handleShareOrPrint}
        >
          共有・印刷する
        </button>
      </div>
    </div>
  );
}
