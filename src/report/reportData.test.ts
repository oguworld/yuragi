import { describe, expect, it } from 'vitest';
import type { DailyRecord, Medication, MedicationLog } from '../db/types';
import { buildReportData } from './reportData';

function rec(date: string, patch: Partial<DailyRecord> = {}): DailyRecord {
  return {
    date,
    symptoms: [],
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
    rec('2026-12-01', { symptoms: ['hotflash'], period: 'yes', flow: 2 }),
    rec('2026-12-02', { symptoms: ['hotflash', 'headache'], period: 'yes', flow: 3 }),
    rec('2026-12-03', { symptoms: [], period: 'no' }),
  ];
  const medications: Medication[] = [
    { id: 'm1', name: 'HRTパッチ', times: ['08:00'], enabled: true, createdAt: 0 },
  ];
  const logs: MedicationLog[] = [
    { date: '2026-12-01', medId: 'm1', time: '08:00', taken: true },
    { date: '2026-12-02', medId: 'm1', time: '08:00', taken: false },
  ];

  it('counts how many days each symptom was selected', () => {
    const data = buildReportData(records, medications, logs, '2026-12-01', '2026-12-03');
    const hotflash = data.symptomRows.find((r) => r.key === 'hotflash')!;
    expect(hotflash.count).toBe(2);
    const headache = data.symptomRows.find((r) => r.key === 'headache')!;
    expect(headache.count).toBe(1);
    const chills = data.symptomRows.find((r) => r.key === 'chills')!;
    expect(chills.count).toBe(0);
  });

  it('builds a sorted daily trend from the number of symptoms selected', () => {
    const data = buildReportData(records, medications, logs, '2026-12-01', '2026-12-03');
    expect(data.trendPoints).toEqual([
      { date: '2026-12-01', value: 1 },
      { date: '2026-12-02', value: 2 },
      { date: '2026-12-03', value: 0 },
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
