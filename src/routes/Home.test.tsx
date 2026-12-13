import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { db } from '../db/schema';
import { addMedication } from '../db/medications';
import { getRecord } from '../db/records';
import { Home } from './Home';
import { todayStr } from '../lib/date';

beforeEach(async () => {
  await db.dailyRecords.clear();
  await db.medications.clear();
  await db.medicationLogs.clear();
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
});
