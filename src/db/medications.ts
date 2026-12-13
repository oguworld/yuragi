import { db } from './schema';
import type { Medication, MedicationLog } from './types';

export async function listMedications(): Promise<Medication[]> {
  return db.medications.orderBy('createdAt').toArray();
}

export async function addMedication(input: { name: string; times: string[] }): Promise<Medication> {
  const med: Medication = {
    id: crypto.randomUUID(),
    name: input.name,
    times: input.times,
    enabled: true,
    createdAt: Date.now(),
  };
  await db.medications.add(med);
  return med;
}

export async function updateMedication(
  id: string,
  patch: Partial<Omit<Medication, 'id'>>,
): Promise<void> {
  await db.medications.update(id, patch);
}

export async function deleteMedication(id: string): Promise<void> {
  await db.transaction('rw', db.medications, db.medicationLogs, async () => {
    await db.medications.delete(id);
    await db.medicationLogs.where('medId').equals(id).delete();
  });
}

export async function getLogsForDate(date: string): Promise<MedicationLog[]> {
  return db.medicationLogs.where('date').equals(date).toArray();
}

export async function getLogsInRange(startDate: string, endDate: string): Promise<MedicationLog[]> {
  return db.medicationLogs.where('date').between(startDate, endDate, true, true).toArray();
}

export async function setTaken(
  date: string,
  medId: string,
  time: string,
  taken: boolean,
): Promise<void> {
  await db.medicationLogs.put({ date, medId, time, taken });
}
