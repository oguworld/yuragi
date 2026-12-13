import Dexie, { type Table } from 'dexie';
import type { DailyRecord, Medication, MedicationLog, Settings } from './types';

// マイグレーションは Dexie の version() を積み増す形で行う。
// スキーマを変える場合は db.version(2).stores({...}).upgrade(tx => ...) を追加すること。
class YuragiDB extends Dexie {
  dailyRecords!: Table<DailyRecord, string>;
  medications!: Table<Medication, string>;
  medicationLogs!: Table<MedicationLog, [string, string, string]>;
  settings!: Table<Settings, string>;

  constructor() {
    super('yuragi');
    this.version(1).stores({
      dailyRecords: 'date, updatedAt',
      medications: 'id, enabled, createdAt',
      medicationLogs: '[date+medId+time], date, medId',
      settings: 'id',
    });
  }
}

export const db = new YuragiDB();
