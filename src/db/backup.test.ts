import { beforeEach, describe, expect, it } from 'vitest';
import { addMedication, setTaken } from './medications';
import { saveRecord } from './records';
import { db } from './schema';
import { patchSettings } from './settings';
import { deleteAllData, exportBackup, importBackup, isBackupPayload } from './backup';

beforeEach(async () => {
  await db.dailyRecords.clear();
  await db.medications.clear();
  await db.medicationLogs.clear();
  await db.settings.clear();
});

async function seedData() {
  await saveRecord({
    date: '2026-12-01',
    symptoms: { hotflash: 2 },
    hotflashCount: 3,
    headacheCount: 0,
    palpitationCount: 0,
    period: 'yes',
    flow: 2,
    discharge: 1,
    maintenance: [],
    mood: 3,
    memo: '記録メモ',
    updatedAt: 0,
  });
  const med = await addMedication({ name: 'HRTパッチ', times: ['08:00'] });
  await setTaken('2026-12-01', med.id, '08:00', true);
  await patchSettings({ consentAcceptedAt: Date.now(), reminderTime: '20:00' });
}

describe('backup / restore / delete-all', () => {
  it('exports a payload recognized by isBackupPayload', async () => {
    await seedData();
    const payload = await exportBackup();
    expect(isBackupPayload(payload)).toBe(true);
    expect(payload.dailyRecords).toHaveLength(1);
    expect(payload.medications).toHaveLength(1);
    expect(payload.medicationLogs).toHaveLength(1);
    expect(payload.settings).toHaveLength(1);
  });

  it('rejects malformed payloads', () => {
    expect(isBackupPayload({ foo: 'bar' })).toBe(false);
    expect(isBackupPayload(null)).toBe(false);
    expect(isBackupPayload([])).toBe(false);
  });

  it('round-trips export -> delete-all -> import back to the original state', async () => {
    await seedData();
    const payload = await exportBackup();

    await deleteAllData();
    expect(await db.dailyRecords.count()).toBe(0);
    expect(await db.medications.count()).toBe(0);
    expect(await db.medicationLogs.count()).toBe(0);
    expect(await db.settings.count()).toBe(0);

    await importBackup(payload);

    const records = await db.dailyRecords.toArray();
    expect(records).toHaveLength(1);
    expect(records[0].memo).toBe('記録メモ');
    expect(records[0].hotflashCount).toBe(3);

    const meds = await db.medications.toArray();
    expect(meds).toHaveLength(1);
    expect(meds[0].name).toBe('HRTパッチ');

    const logs = await db.medicationLogs.toArray();
    expect(logs).toHaveLength(1);
    expect(logs[0].taken).toBe(true);

    const settings = await db.settings.toArray();
    expect(settings).toHaveLength(1);
    expect(settings[0].reminderTime).toBe('20:00');
  });

  it('deleteAllData leaves every store empty', async () => {
    await seedData();
    await deleteAllData();
    expect(await db.dailyRecords.count()).toBe(0);
    expect(await db.medications.count()).toBe(0);
    expect(await db.medicationLogs.count()).toBe(0);
    expect(await db.settings.count()).toBe(0);
  });
});
