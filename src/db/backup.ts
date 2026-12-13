import { db } from './schema';
import type { DailyRecord, Medication, MedicationLog, Settings } from './types';

export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: number;
  dailyRecords: DailyRecord[];
  medications: Medication[];
  medicationLogs: MedicationLog[];
  settings: Settings[];
}

export async function exportBackup(): Promise<BackupPayload> {
  const [dailyRecords, medications, medicationLogs, settings] = await Promise.all([
    db.dailyRecords.toArray(),
    db.medications.toArray(),
    db.medicationLogs.toArray(),
    db.settings.toArray(),
  ]);
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: Date.now(),
    dailyRecords,
    medications,
    medicationLogs,
    settings,
  };
}

export function isBackupPayload(value: unknown): value is BackupPayload {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.schemaVersion === 'number' &&
    Array.isArray(v.dailyRecords) &&
    Array.isArray(v.medications) &&
    Array.isArray(v.medicationLogs) &&
    Array.isArray(v.settings)
  );
}

export async function importBackup(payload: BackupPayload): Promise<void> {
  await db.transaction(
    'rw',
    db.dailyRecords,
    db.medications,
    db.medicationLogs,
    db.settings,
    async () => {
      await Promise.all([
        db.dailyRecords.clear(),
        db.medications.clear(),
        db.medicationLogs.clear(),
        db.settings.clear(),
      ]);
      await Promise.all([
        db.dailyRecords.bulkAdd(payload.dailyRecords),
        db.medications.bulkAdd(payload.medications),
        db.medicationLogs.bulkAdd(payload.medicationLogs),
        db.settings.bulkAdd(payload.settings),
      ]);
    },
  );
}

export async function deleteAllData(): Promise<void> {
  await db.transaction(
    'rw',
    db.dailyRecords,
    db.medications,
    db.medicationLogs,
    db.settings,
    async () => {
      await Promise.all([
        db.dailyRecords.clear(),
        db.medications.clear(),
        db.medicationLogs.clear(),
        db.settings.clear(),
      ]);
    },
  );
}
