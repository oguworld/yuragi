/// <reference types="node" />
import { readFile } from 'node:fs/promises';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReportData } from './reportData';

const originalFetch = globalThis.fetch;

beforeEach(() => {
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    const path = url.startsWith('/fonts/') ? `public${url}` : url;
    const buf = await readFile(path);
    return new Response(buf);
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

const sampleData: ReportData = {
  startDate: '2026-12-01',
  endDate: '2026-12-13',
  symptomRows: [
    { key: 'hotflash', label: 'ホットフラッシュ', average: 1.5, max: 3 },
    { key: 'chills', label: '寒気', average: null, max: null },
  ] as ReportData['symptomRows'],
  trendPoints: [
    { date: '2026-12-01', value: 1 },
    { date: '2026-12-02', value: null },
    { date: '2026-12-03', value: 3 },
  ],
  periodRows: [{ date: '2026-12-01', period: 'yes', flow: 2 }],
  medicationRows: [{ medId: 'm1', name: 'HRTパッチ', times: ['08:00'], adherence: 0.8 }],
};

describe('generateReportPdf', () => {
  it('produces a non-empty PDF without throwing, embedding the Japanese font', async () => {
    const { generateReportPdf } = await import('./pdf');
    const doc = await generateReportPdf(
      sampleData,
      {
        includeGraph: true,
        includePeriod: true,
        includeMedication: true,
        includeSMI: true,
        includeDoctorNotes: true,
        doctorNotes: '次の受診で漢方薬について相談したいです',
      },
      'yuragi',
    );
    const bytes: ArrayBuffer = doc.output('arraybuffer');
    expect(bytes.byteLength).toBeGreaterThan(10_000);
  });
});
