import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './schema';
import { getRecord, getRecordsInRange, incrementCount, patchRecord, saveRecord } from './records';

beforeEach(async () => {
  await db.dailyRecords.clear();
});

describe('records', () => {
  it('returns an empty record when nothing is saved yet', async () => {
    const rec = await getRecord('2026-12-13');
    expect(rec.date).toBe('2026-12-13');
    expect(rec.hotflashCount).toBe(0);
    expect(rec.symptoms).toEqual([]);
  });

  it('saves and retrieves a record (overwrite on same date)', async () => {
    await saveRecord({
      date: '2026-12-13',
      symptoms: ['hotflash'],
      hotflashCount: 1,
      headacheCount: 0,
      palpitationCount: 0,
      period: 'yes',
      flow: 2,
      discharge: null,
      maintenance: [],
      mood: 3,
      memo: 'テスト',
      updatedAt: 0,
    });
    const rec = await getRecord('2026-12-13');
    expect(rec.symptoms).toEqual(['hotflash']);
    expect(rec.memo).toBe('テスト');

    await patchRecord('2026-12-13', { memo: '更新後' });
    const updated = await getRecord('2026-12-13');
    expect(updated.memo).toBe('更新後');
    expect(updated.symptoms).toEqual(['hotflash']); // 部分更新で他フィールドは保持される
  });

  it('increments and never goes below zero', async () => {
    await incrementCount('2026-12-13', 'hotflashCount', 1);
    await incrementCount('2026-12-13', 'hotflashCount', 1);
    let rec = await getRecord('2026-12-13');
    expect(rec.hotflashCount).toBe(2);

    await incrementCount('2026-12-13', 'hotflashCount', -1);
    rec = await getRecord('2026-12-13');
    expect(rec.hotflashCount).toBe(1);

    await incrementCount('2026-12-13', 'hotflashCount', -10);
    rec = await getRecord('2026-12-13');
    expect(rec.hotflashCount).toBe(0);
  });

  it('filters records within a date range', async () => {
    await saveRecord({ ...emptyLike('2026-12-01') });
    await saveRecord({ ...emptyLike('2026-12-10') });
    await saveRecord({ ...emptyLike('2026-12-20') });

    const result = await getRecordsInRange('2026-12-05', '2026-12-15');
    expect(result.map((r) => r.date)).toEqual(['2026-12-10']);
  });
});

function emptyLike(date: string) {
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
  };
}
