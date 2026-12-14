import { describe, expect, it } from 'vitest';
import type { DailyRecord, Medication, MedicationLog } from '../db/types';
import { buildReportData } from './reportData';

function rec(date: string, patch: Partial<DailyRecord> = {}): DailyRecord {
  return {
    date,
    symptoms: {},
    hotflashCount: 0,
    headacheCount: 0,
    palpitationCount: 0,
    period: null,
    flow: null,
    discharge: null,
    maintenance: [],
    mood: null,
    memo: '',
    updatedAt: 0,
    ...patch,
  };
}

describe('buildReportData', () => {
  const records: DailyRecord[] = [
    rec('2026-12-01', { symptoms: { hotflash: 1 }, period: 'yes', flow: 2 }),
    rec('2026-12-02', { symptoms: { hotflash: 3, headache: 2 }, period: 'yes', flow: 3 }),
    rec('2026-12-03', { symptoms: {}, period: 'no' }),
  ];
  const medications: Medication[] = [
    { id: 'm1', name: 'HRTパッチ', times: ['08:00'], enabled: true, createdAt: 0 },
  ];
  const logs: MedicationLog[] = [
    { date: '2026-12-01', medId: 'm1', time: '08:00', taken: true },
    { date: '2026-12-02', medId: 'm1', time: '08:00', taken: false },
  ];

  it('computes per-symptom average/max', () => {
    const data = buildReportData(records, medications, logs, '2026-12-01', '2026-12-03');
    const hotflash = data.symptomRows.find((r) => r.key === 'hotflash')!;
    expect(hotflash.average).toBe(2);
    expect(hotflash.max).toBe(3);
    const chills = data.symptomRows.find((r) => r.key === 'chills')!;
    expect(chills.average).toBeNull();
  });

  it('builds a sorted daily trend from per-day max severity', () => {
    const data = buildReportData(records, medications, logs, '2026-12-01', '2026-12-03');
    expect(data.trendPoints).toEqual([
      { date: '2026-12-01', value: 1 },
      { date: '2026-12-02', value: 3 },
      { date: '2026-12-03', value: null },
    ]);
  });

  it('only lists days with an actual period (excludes "no")', () => {
    const data = buildReportData(records, medications, logs, '2026-12-01', '2026-12-03');
    expect(data.periodRows).toEqual([
      { date: '2026-12-01', period: 'yes', flow: 2 },
      { date: '2026-12-02', period: 'yes', flow: 3 },
    ]);
  });

  it('computes medication adherence from logs in range', () => {
    const data = buildReportData(records, medications, logs, '2026-12-01', '2026-12-03');
    expect(data.medicationRows).toEqual([
      { medId: 'm1', name: 'HRTパッチ', times: ['08:00'], adherence: 0.5 },
    ]);
  });
});
