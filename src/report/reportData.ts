import type { DailyRecord, Medication, MedicationLog, SymptomKey } from '../db/types';
import { SYMPTOM_KEYS, SYMPTOM_LABELS } from '../db/types';
import { medicationAdherenceRate, symptomCountOfDay, symptomOccurrenceCount } from './aggregate';

export interface SymptomSummaryRow {
  key: SymptomKey;
  label: string;
  count: number; // 期間内でこの症状を選択した日数
}

export interface PeriodEntryRow {
  date: string;
  period: 'yes' | 'spotting';
  flow: 0 | 1 | 2 | 3 | null;
}

export interface MedicationSummaryRow {
  medId: string;
  name: string;
  times: string[];
  adherence: number | null;
}

export interface TrendPoint {
  date: string;
  value: number | null; // その日に選択された症状の数(記録が無い日はnull)
}

export interface ReportData {
  startDate: string;
  endDate: string;
  symptomRows: SymptomSummaryRow[];
  trendPoints: TrendPoint[];
  periodRows: PeriodEntryRow[];
  medicationRows: MedicationSummaryRow[];
}

export function buildReportData(
  records: DailyRecord[],
  medications: Medication[],
  logs: MedicationLog[],
  startDate: string,
  endDate: string,
): ReportData {
  const symptomRows: SymptomSummaryRow[] = SYMPTOM_KEYS.map((key) => ({
    key,
    label: SYMPTOM_LABELS[key],
    count: symptomOccurrenceCount(records, key),
  }));

  const trendPoints: TrendPoint[] = records
    .map((rec) => ({ date: rec.date, value: symptomCountOfDay(rec) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const periodRows: PeriodEntryRow[] = records
    .filter((r): r is DailyRecord & { period: 'yes' | 'spotting' } => r.period === 'yes' || r.period === 'spotting')
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => ({ date: r.date, period: r.period, flow: r.flow }));

  const medicationRows: MedicationSummaryRow[] = medications.map((med) => {
    const medLogs = logs.filter((l) => l.medId === med.id);
    return {
      medId: med.id,
      name: med.name,
      times: med.times,
      adherence: medicationAdherenceRate(medLogs),
    };
  });

  return { startDate, endDate, symptomRows, trendPoints, periodRows, medicationRows };
}
