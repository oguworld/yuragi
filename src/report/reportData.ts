import type { DailyRecord, Medication, MedicationLog, Severity, SymptomKey } from '../db/types';
import { SYMPTOM_KEYS, SYMPTOM_LABELS } from '../db/types';
import { average, max, medicationAdherenceRate, severityValues } from './aggregate';

export interface SymptomSummaryRow {
  key: SymptomKey;
  label: string;
  average: number | null;
  max: Severity | null;
}

export interface PeriodEntryRow {
  date: string;
  period: 'yes' | 'spotting';
  flow: number | null;
}

export interface MedicationSummaryRow {
  medId: string;
  name: string;
  times: string[];
  adherence: number | null;
}

export interface TrendPoint {
  date: string;
  value: number | null;
}

export interface ReportData {
  startDate: string;
  endDate: string;
  symptomRows: SymptomSummaryRow[];
  trendPoints: TrendPoint[];
  periodRows: PeriodEntryRow[];
  medicationRows: MedicationSummaryRow[];
}

function maxOfDay(record: DailyRecord): number | null {
  const values = Object.values(record.symptoms).filter((v): v is Severity => v !== undefined);
  return values.length === 0 ? null : Math.max(...values);
}

export function buildReportData(
  records: DailyRecord[],
  medications: Medication[],
  logs: MedicationLog[],
  startDate: string,
  endDate: string,
): ReportData {
  const symptomRows: SymptomSummaryRow[] = SYMPTOM_KEYS.map((key) => {
    const values = severityValues(records, key);
    return { key, label: SYMPTOM_LABELS[key], average: average(values), max: max(values) as Severity | null };
  });

  const trendPoints: TrendPoint[] = records
    .map((rec) => ({ date: rec.date, value: maxOfDay(rec) }))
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
