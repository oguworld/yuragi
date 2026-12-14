import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { db } from '../db/schema';
import { addMedication } from '../db/medications';
import { getRecord, saveRecord } from '../db/records';
import { markTutorialSeen } from '../lib/tutorialSeen';
import { Home } from './Home';
import { addDays, todayStr } from '../lib/date';

beforeEach(async () => {
  await db.dailyRecords.clear();
  await db.medications.clear();
  await db.medicationLogs.clear();
  // チュートリアルモーダルは別のdescribeブロックで個別にテストするため、
  // それ以外のテストでは「既読」にしておいて自動表示されないようにする
  markTutorialSeen();
});

function renderHome() {
  const router = createMemoryRouter([{ path: '/', element: <Home /> }], { initialEntries: ['/'] });
  render(<RouterProvider router={router} />);
}

describe('Home screen', () => {
  it('increments hotflash count on tap and can be undone', async () => {
    const user = userEvent.setup();
    renderHome();

    const tapButton = await screen.findByRole('button', { name: 'ホットフラッシュを記録' });
    await user.click(tapButton);

    await waitFor(async () => {
      const rec = await getRecord(todayStr());
      expect(rec.hotflashCount).toBe(1);
    });

    await user.click(await screen.findByRole('button', { name: '元に戻す' }));

    await waitFor(async () => {
      const rec = await getRecord(todayStr());
      expect(rec.hotflashCount).toBe(0);
    });
  });

  it('shows a link to settings when no medications are registered', async () => {
    renderHome();
    expect(await screen.findByText('設定で追加')).toBeInTheDocument();
  });

  it('lists registered medications and toggles taken state', async () => {
    await addMedication({ name: 'ホルモン補充療法', times: ['08:00'] });
    const user = userEvent.setup();
    renderHome();

    const checkbox = await screen.findByRole('checkbox');
    expect(checkbox).not.toBeChecked();
    await user.click(checkbox);
    await waitFor(() => expect(checkbox).toBeChecked());
  });

  it('does not show the gentle consult advisory with no concerning records', async () => {
    renderHome();
    await screen.findByText('今日の調子はいかがですか?');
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
      mood: null,
      memo: '',
      updatedAt: 0,
    };
    await saveRecord({ ...base, date: addDays(today, -2), symptoms: { hotflash: 3 } });
    await saveRecord({ ...base, date: addDays(today, -1), symptoms: { hotflash: 3 } });
    await saveRecord({ ...base, date: today, symptoms: { hotflash: 3 } });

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
    await screen.findByText('今日の調子はいかがですか?');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
