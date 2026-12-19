import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { db } from '../db/schema';
import { saveRecord } from '../db/records';
import { patchSettings } from '../db/settings';
import type { MaintenanceKey, SymptomKey } from '../db/types';
import { markTutorialSeen } from '../lib/tutorialSeen';
import { Home } from './Home';
import { addDays, todayStr } from '../lib/date';

beforeEach(async () => {
  await db.dailyRecords.clear();
  await db.medications.clear();
  await db.medicationLogs.clear();
  await db.settings.clear();
  // チュートリアルモーダルは別のdescribeブロックで個別にテストするため、
  // それ以外のテストでは「既読」にしておいて自動表示されないようにする
  markTutorialSeen();
});

function renderHome() {
  const router = createMemoryRouter(
    [
      { path: '/', element: <Home /> },
      { path: '/record', element: <div>record-stub</div> },
    ],
    { initialEntries: ['/'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('Home screen', () => {
  it('shows today in the detail panel by default, with no record', async () => {
    renderHome();
    expect(await screen.findByText('まだ記録がありません。')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '記録する' })).toBeInTheDocument();
  });

  it('navigates to the record screen for the selected date when the detail panel button is pressed', async () => {
    const user = userEvent.setup();
    const router = renderHome();
    const today = todayStr();

    await user.click(await screen.findByRole('button', { name: '記録する' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/record'));
    expect(router.state.location.search).toBe(`?date=${today}`);
  });

  it('shows recorded symptoms and memo in the day detail panel', async () => {
    const today = todayStr();
    await saveRecord({
      date: today,
      symptoms: ['hotflash'],
      hotflashCount: 0,
      headacheCount: 0,
      palpitationCount: 0,
      period: null,
      flow: null,
      discharge: null,
      maintenance: ['salon'],
      mood: null,
      memo: 'よく眠れた',
      updatedAt: 0,
    });

    renderHome();

    expect(await screen.findByText('症状: ホットフラッシュ')).toBeInTheDocument();
    expect(screen.getByText('メンテナンス: 美容院')).toBeInTheDocument();
    expect(screen.getByText('よく眠れた')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '編集する' })).toBeInTheDocument();
  });

  it('updates the detail panel when a different calendar cell is tapped', async () => {
    const user = userEvent.setup();
    const today = todayStr();
    const yesterday = addDays(today, -1);
    await saveRecord({
      date: yesterday,
      symptoms: ['headache'],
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
    });

    renderHome();
    const day = Number(yesterday.slice(8, 10));
    await user.click(await screen.findByRole('button', { name: new RegExp(`^${day}日:`) }));

    expect(await screen.findByText('症状: 頭痛')).toBeInTheDocument();
  });

  it('shows a one-character symptom abbreviation on the calendar cell', async () => {
    const today = todayStr();
    await saveRecord({
      date: today,
      symptoms: ['hotflash', 'lowerBackPain'],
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
    });

    renderHome();
    const day = Number(today.slice(8, 10));
    const cell = await screen.findByRole('button', {
      name: new RegExp(`^${day}日: .*症状: ホットフラッシュ、腰痛`),
    });
    expect(cell).toHaveTextContent('ホ');
    expect(cell).toHaveTextContent('腰');
  });

  it('marks days with a recorded period on the calendar', async () => {
    const today = todayStr();
    await saveRecord({
      date: today,
      symptoms: [],
      hotflashCount: 0,
      headacheCount: 0,
      palpitationCount: 0,
      period: 'yes',
      flow: 2,
      discharge: null,
      maintenance: [],
      mood: null,
      memo: '',
      updatedAt: 0,
    });

    renderHome();
    const day = Number(today.slice(8, 10));
    expect(await screen.findByRole('button', { name: `${day}日: 月経の記録あり(生理1日目)` })).toBeInTheDocument();
  });

  it('numbers consecutive period days as 生理N日目', async () => {
    const today = todayStr();
    const base = {
      symptoms: [] as SymptomKey[],
      hotflashCount: 0,
      headacheCount: 0,
      palpitationCount: 0,
      flow: 2 as const,
      discharge: null,
      maintenance: [] as MaintenanceKey[],
      mood: null,
      memo: '',
      updatedAt: 0,
    };
    await saveRecord({ ...base, date: addDays(today, -1), period: 'yes' });
    await saveRecord({ ...base, date: today, period: 'yes' });

    renderHome();
    const day = Number(today.slice(8, 10));
    expect(await screen.findByRole('button', { name: `${day}日: 月経の記録あり(生理2日目)` })).toBeInTheDocument();
  });

  it('shows the fertile window computed from manually entered cycle settings when no history exists', async () => {
    // 月またぎで判定が揺れないよう、月の半ばに固定する
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 5, 15));
    try {
      const today = todayStr();
      // 前回の月経開始日を50日前、平均周期を28日とすると、次回開始予定は today+6
      // 排卵予定日はそこから14日前、妊娠しやすい期間はその3日前〜2日後
      await patchSettings({ cycleLastPeriodStart: addDays(today, -50), cycleAverageDays: 28 });

      renderHome();
      const nextStart = addDays(today, 6);
      const ovulation = addDays(nextStart, -14);
      const fertileDay = Number(addDays(ovulation, -3).slice(8, 10));
      expect(
        await screen.findByRole('button', { name: new RegExp(`^${fertileDay}日: .*妊娠しやすい期間`) }),
      ).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows a 今日 shortcut button after switching month, which jumps back to the current month', async () => {
    const user = userEvent.setup();
    renderHome();

    expect(screen.queryByRole('button', { name: '今日' })).not.toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: '次の月' }));
    await user.click(await screen.findByRole('button', { name: '今日' }));

    await waitFor(() => expect(screen.queryByRole('button', { name: '今日' })).not.toBeInTheDocument());
  });

  it('does not show the gentle consult advisory with no concerning records', async () => {
    renderHome();
    await screen.findByRole('button', { name: '前の月' });
    expect(screen.queryByText(/医療機関への受診をご検討ください/)).not.toBeInTheDocument();
  });

  it('shows the gentle consult advisory after 3 consecutive days of severe hotflash', async () => {
    const today = todayStr();
    const base = {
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
    await saveRecord({ ...base, date: addDays(today, -2), symptoms: ['hotflash'] });
    await saveRecord({ ...base, date: addDays(today, -1), symptoms: ['hotflash'] });
    await saveRecord({ ...base, date: today, symptoms: ['hotflash'] });

    renderHome();
    expect(await screen.findByText(/医療機関への受診をご検討ください/)).toBeInTheDocument();
  });
});

describe('Home screen tutorial', () => {
  it('shows the tutorial automatically on first visit and hides it after closing', async () => {
    localStorage.clear();
    const user = userEvent.setup();
    renderHome();

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'スキップ' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not show the tutorial again once it has been seen', async () => {
    markTutorialSeen();
    renderHome();
    await screen.findByRole('button', { name: '前の月' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
