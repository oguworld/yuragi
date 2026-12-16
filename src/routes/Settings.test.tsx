import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { db } from '../db/schema';
import { listMedications } from '../db/medications';
import { getSettings, patchSettings } from '../db/settings';
import { saveRecord } from '../db/records';
import { Settings } from './Settings';

beforeEach(async () => {
  await db.dailyRecords.clear();
  await db.medications.clear();
  await db.medicationLogs.clear();
  await db.settings.clear();
  await patchSettings({ consentAcceptedAt: Date.now() });
});

function renderSettings() {
  const router = createMemoryRouter(
    [
      { path: '/settings', element: <Settings /> },
      { path: '/consent', element: <div>consent-stub</div> },
    ],
    { initialEntries: ['/settings'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('Settings screen', () => {
  it('adds a medication with a time and shows it in the list', async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(await screen.findByRole('button', { name: '薬を追加' }));
    await user.type(screen.getByLabelText('薬名'), 'HRTパッチ');
    await user.click(screen.getByRole('button', { name: '保存する' }));

    await waitFor(async () => {
      const meds = await listMedications();
      expect(meds).toHaveLength(1);
      expect(meds[0].name).toBe('HRTパッチ');
      expect(meds[0].times).toEqual(['08:00']);
    });
    expect(await screen.findByText('HRTパッチ')).toBeInTheDocument();
  });

  it('deletes a medication after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const user = userEvent.setup();
    renderSettings();

    await user.click(await screen.findByRole('button', { name: '薬を追加' }));
    await user.type(screen.getByLabelText('薬名'), '漢方薬');
    await user.click(screen.getByRole('button', { name: '保存する' }));
    await screen.findByText('漢方薬');

    await user.click(screen.getByRole('button', { name: '削除' }));

    await waitFor(async () => {
      expect(await listMedications()).toHaveLength(0);
    });
    vi.restoreAllMocks();
  });

  it('enabling notifications sets a default reminder time', async () => {
    const user = userEvent.setup();
    renderSettings();

    const toggle = await screen.findByRole('checkbox', { name: '記録のリマインドを受け取る' });
    expect(toggle).not.toBeChecked();
    await user.click(toggle);

    await waitFor(async () => {
      const s = await getSettings();
      expect(s.reminderTime).toBe('20:00');
    });
  });

  it('runs the two-step confirmation before deleting all data', async () => {
    const user = userEvent.setup();
    await saveRecord({
      date: '2026-12-01',
      symptoms: ['hotflash'],
      hotflashCount: 1,
      headacheCount: 0,
      palpitationCount: 0,
      period: null,
      flow: null,
      discharge: null,
      maintenance: [],
      mood: null,
      memo: '',
      updatedAt: 0,
    });

    const router = renderSettings();
    await user.click(await screen.findByRole('button', { name: 'すべてのデータを削除' }));
    await user.click(await screen.findByRole('button', { name: '削除する' }));
    await user.click(await screen.findByRole('button', { name: '完全に削除する' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/consent'));
    expect(await db.dailyRecords.count()).toBe(0);
    expect(await db.settings.count()).toBe(0);
  });

  it('opens and closes the usage tutorial', async () => {
    const user = userEvent.setup();
    renderSettings();

    await user.click(await screen.findByRole('button', { name: '使い方ガイドを見る' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'スキップ' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('saves the manually entered cycle start date and average length', async () => {
    renderSettings();

    const dateInput = await screen.findByLabelText('前回の月経開始日');
    fireEvent.change(dateInput, { target: { value: '2026-11-01' } });
    await waitFor(async () => expect((await getSettings()).cycleLastPeriodStart).toBe('2026-11-01'));

    const daysInput = screen.getByLabelText('平均周期日数');
    fireEvent.change(daysInput, { target: { value: '28' } });
    fireEvent.blur(daysInput);

    await waitFor(async () => {
      const settings = await getSettings();
      expect(settings.cycleLastPeriodStart).toBe('2026-11-01');
      expect(settings.cycleAverageDays).toBe(28);
    });
  });

  it('clamps the average cycle length to the valid range on blur', async () => {
    renderSettings();

    const daysInput = await screen.findByLabelText('平均周期日数');
    fireEvent.change(daysInput, { target: { value: '9999' } });
    fireEvent.blur(daysInput);

    await waitFor(async () => {
      const settings = await getSettings();
      expect(settings.cycleAverageDays).toBe(60);
    });
  });

  it('does not clamp or save while the user is still typing each digit', async () => {
    const user = userEvent.setup();
    renderSettings();

    const daysInput = (await screen.findByLabelText('平均周期日数')) as HTMLInputElement;
    await user.type(daysInput, '28');
    // blurする前はDBへ保存されず、入力中の表示も丸められない
    expect(daysInput.value).toBe('28');
    expect((await getSettings()).cycleAverageDays).toBeNull();

    await user.tab(); // blur
    await waitFor(async () => expect((await getSettings()).cycleAverageDays).toBe(28));
    expect(daysInput.value).toBe('28');
  });
});
