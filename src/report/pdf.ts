import type { jsPDF } from 'jspdf';
import { FLOW_LABELS } from '../db/types';
import type { ReportData, TrendPoint } from './reportData';

export interface ReportOptions {
  includeGraph: boolean;
  includePeriod: boolean;
  includeMedication: boolean;
  includeSMI: boolean;
  includeDoctorNotes: boolean;
  doctorNotes: string;
}

const MARGIN_X = 15;
const PAGE_WIDTH = 210;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const DISCLAIMER =
  'この記録は診断を目的としたものではありません。記録のみを目的としており、医療上の判断は医療機関にご相談ください。';

async function fetchAsBase64(url: string): Promise<string> {
  const buf = await (await fetch(url)).arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function registerJapaneseFont(doc: jsPDF): Promise<void> {
  const [regular, bold] = await Promise.all([
    fetchAsBase64('/fonts/NotoSansJP-Regular.ttf'),
    fetchAsBase64('/fonts/NotoSansJP-Bold.ttf'),
  ]);
  doc.addFileToVFS('NotoSansJP-Regular.ttf', regular);
  doc.addFont('NotoSansJP-Regular.ttf', 'NotoSansJP', 'normal');
  doc.addFileToVFS('NotoSansJP-Bold.ttf', bold);
  doc.addFont('NotoSansJP-Bold.ttf', 'NotoSansJP', 'bold');
  doc.setFont('NotoSansJP', 'normal');
}

// 症状の推移を簡易な棒で描く(記録のない日は棒を描かず空白のまま=折れ線の欠損と同じ考え方)
function drawTrendBars(doc: jsPDF, x: number, y: number, width: number, height: number, points: TrendPoint[]): number {
  if (points.length === 0) {
    doc.setFontSize(9);
    doc.text('記録がありません', x, y + height / 2);
    return y + height + 4;
  }
  const gap = 0.6;
  const barWidth = Math.max(0.4, width / points.length - gap);
  const maxValue = Math.max(1, ...points.map((p) => p.value ?? 0));
  doc.setDrawColor(212, 198, 188);
  doc.line(x, y + height, x + width, y + height);
  points.forEach((p, i) => {
    if (p.value === null || p.value === 0) return;
    const barHeight = Math.max(0.5, (p.value / maxValue) * height);
    const bx = x + i * (barWidth + gap);
    doc.setFillColor(162, 75, 88);
    doc.rect(bx, y + height - barHeight, barWidth, barHeight, 'F');
  });
  return y + height + 6;
}

export async function generateReportPdf(
  data: ReportData,
  options: ReportOptions,
  appName: string,
): Promise<jsPDF> {
  // jsPDFはこの画面以外では使わないため、初回表示を軽くするために遅延importする
  const { jsPDF: JsPdf } = await import('jspdf');
  const doc = new JsPdf({ unit: 'mm', format: 'a4' });
  await registerJapaneseFont(doc);

  let y = 18;

  doc.setFont('NotoSansJP', 'bold');
  doc.setFontSize(16);
  doc.text(`${appName} 記録レポート`, MARGIN_X, y);
  y += 7;

  doc.setFont('NotoSansJP', 'normal');
  doc.setFontSize(10);
  doc.text(`対象期間: ${data.startDate} 〜 ${data.endDate}`, MARGIN_X, y);
  y += 8;

  if (options.includeGraph) {
    doc.setFont('NotoSansJP', 'bold');
    doc.setFontSize(12);
    doc.text('症状の推移(その日に選択した症状の数)', MARGIN_X, y);
    y += 5;
    y = drawTrendBars(doc, MARGIN_X, y, CONTENT_WIDTH, 18, data.trendPoints);

    doc.setFont('NotoSansJP', 'bold');
    doc.setFontSize(11);
    doc.text('症状ごとの記録日数', MARGIN_X, y);
    y += 5;
    doc.setFont('NotoSansJP', 'normal');
    doc.setFontSize(9);
    const recordedSymptoms = data.symptomRows.filter((row) => row.count > 0);
    if (recordedSymptoms.length === 0) {
      doc.text('期間内に選択された症状はありません', MARGIN_X, y);
      y += 4.5;
    } else {
      for (const row of recordedSymptoms) {
        doc.text(`${row.label}: ${row.count}日`, MARGIN_X, y);
        y += 4.5;
      }
    }
    y += 3;
  }

  if (options.includePeriod) {
    doc.setFont('NotoSansJP', 'bold');
    doc.setFontSize(11);
    doc.text('月経の記録', MARGIN_X, y);
    y += 5;
    doc.setFont('NotoSansJP', 'normal');
    doc.setFontSize(9);
    if (data.periodRows.length === 0) {
      doc.text('期間内の記録はありません', MARGIN_X, y);
      y += 4.5;
    } else {
      for (const row of data.periodRows) {
        const flowText = row.flow !== null ? FLOW_LABELS[row.flow] : '-';
        const periodText = row.period === 'yes' ? 'あり' : '不正出血';
        doc.text(`${row.date}: ${periodText}(出血量: ${flowText})`, MARGIN_X, y);
        y += 4.5;
      }
    }
    y += 3;
  }

  if (options.includeMedication) {
    doc.setFont('NotoSansJP', 'bold');
    doc.setFontSize(11);
    doc.text('服薬の一覧', MARGIN_X, y);
    y += 5;
    doc.setFont('NotoSansJP', 'normal');
    doc.setFontSize(9);
    if (data.medicationRows.length === 0) {
      doc.text('登録されている薬はありません', MARGIN_X, y);
      y += 4.5;
    } else {
      for (const row of data.medicationRows) {
        const rate = row.adherence !== null ? `${Math.round(row.adherence * 100)}%` : '-';
        doc.text(`${row.name}(${row.times.join('、')}): 服用率 ${rate}`, MARGIN_X, y);
        y += 4.5;
      }
    }
    y += 3;
  }

  if (options.includeSMI) {
    doc.setFont('NotoSansJP', 'bold');
    doc.setFontSize(11);
    doc.text('簡易更年期指数(SMI)', MARGIN_X, y);
    y += 5;
    doc.setFont('NotoSansJP', 'normal');
    doc.setFontSize(9);
    doc.text('この項目の採点内容は今後追加予定です(監修医確認後)。', MARGIN_X, y);
    y += 7;
  }

  if (options.includeDoctorNotes) {
    doc.setFont('NotoSansJP', 'bold');
    doc.setFontSize(11);
    doc.text('医師に聞きたいこと', MARGIN_X, y);
    y += 5;
    doc.setFont('NotoSansJP', 'normal');
    doc.setFontSize(9);
    const lines: string[] = doc.splitTextToSize(options.doctorNotes || '(記入なし)', CONTENT_WIDTH);
    doc.text(lines, MARGIN_X, y);
    y += lines.length * 4.5 + 3;
  }

  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  const disclaimerLines: string[] = doc.splitTextToSize(DISCLAIMER, CONTENT_WIDTH);
  doc.text(disclaimerLines, MARGIN_X, 285);

  return doc;
}
