import { db } from './schema';
import type { DailyRecord } from './types';

export function emptyRecord(date: string): DailyRecord {
  return {
    date,
    symptoms: [],
    hotflashCount: 0,
    headacheCount: 0,
    palpitationCount: 0,
    period: null,
    flow: null,
    discharge: null,
    mood: null,
    maintenance: [],
    memo: '',
    updatedAt: Date.now(),
  };
}

export async function getRecord(date: string): Promise<DailyRecord> {
  const rec = await db.dailyRecords.get(date);
  return rec ?? emptyRecord(date);
}

export async function saveRecord(record: DailyRecord): Promise<void> {
  await db.dailyRecords.put({ ...record, updatedAt: Date.now() });
}

export async function patchRecord(
  date: string,
  patch: Partial<DailyRecord>,
): Promise<DailyRecord> {
  const current = await getRecord(date);
  const next: DailyRecord = { ...current, ...patch, date, updatedAt: Date.now() };
  await db.dailyRecords.put(next);
  return next;
}

export async function incrementCount(
  date: string,
  field: 'hotflashCount' | 'headacheCount' | 'palpitationCount',
  delta: number,
): Promise<DailyRecord> {
  const current = await getRecord(date);
  const value = Math.max(0, (current[field] ?? 0) + delta);
  return patchRecord(date, { [field]: value } as Partial<DailyRecord>);
}

export async function getRecordsInRange(
  startDate: string,
  endDate: string,
): Promise<DailyRecord[]> {
  return db.dailyRecords.where('date').between(startDate, endDate, true, true).sortBy('date');
}

export async function getAllRecords(): Promise<DailyRecord[]> {
  return db.dailyRecords.toArray();
}
