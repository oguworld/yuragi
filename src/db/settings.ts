import { db } from './schema';
import type { Settings } from './types';

const SETTINGS_ID = 'settings' as const;

export function defaultSettings(): Settings {
  return {
    id: SETTINGS_ID,
    consentAcceptedAt: null,
    reminderTime: null,
    notifyFrequency: 'normal',
    lastBackupAt: null,
    cycleLastPeriodStart: null,
    cycleAverageDays: null,
  };
}

export async function getSettings(): Promise<Settings> {
  const s = await db.settings.get(SETTINGS_ID);
  return s ?? defaultSettings();
}

export async function patchSettings(patch: Partial<Settings>): Promise<Settings> {
  const current = await getSettings();
  const next: Settings = { ...current, ...patch, id: SETTINGS_ID };
  await db.settings.put(next);
  return next;
}
