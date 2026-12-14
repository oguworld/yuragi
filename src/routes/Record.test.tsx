import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { db } from '../db/schema';
import { getRecord } from '../db/records';
import { Record } from './Record';
import { todayStr } from '../lib/date';

beforeEach(async () => {
  await db.dailyRecords.clear();
});

function renderRecord(initialPath = '/record') {
  const router = createMemoryRouter(
    [
      { path: '/record', element: <Record /> },
      { path: '/', element: <div>home-stub</div> },
    ],
    { initialEntries: [initialPath] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('Record screen', () => {
  it('saves selected severities, period/flow, mood and memo', async () => {
    const user = userEvent.setup();
    renderRecord();

    await screen.findByText('症状');

    await user.click(screen.getAllByRole('button', { name: '重い' })[0]);

    await user.click(screen.getByRole('button', { name: 'あり' }));
    await user.click(await screen.findByRole('button', { name: '多い' }));
    await user.click(screen.getByRole('button', { name: 'つらい' }));

    const memo = screen.getByLabelText('ひとことメモ(任意)');
    await user.type(memo, 'しんどい一日だった');

    await user.click(screen.getByRole('button', { name: '保存する' }));

    await waitFor(async () => {
      const rec = await getRecord(todayStr());
      expect(rec.symptoms.hotflash).toBe(3);
      expect(rec.period).toBe('yes');
      expect(rec.flow).toBe(3);
      expect(rec.mood).toBe(1);
      expect(rec.memo).toBe('しんどい一日だった');
    });
  });

  it('toggling the same severity twice clears it', async () => {
    const user = userEvent.setup();
    renderRecord();
    await screen.findByText('症状');

    const button = screen.getAllByRole('button', { name: '軽い' })[0];
    await user.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    await user.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('respects the ?date= query param', async () => {
    renderRecord('/record?date=2026-01-05');
    expect(await screen.findByText('1月5日(月)の記録')).toBeInTheDocument();
  });

  it('navigates back to home after saving, without the unsaved-changes dialog blocking it', async () => {
    const user = userEvent.setup();
    renderRecord();
    await screen.findByText('症状');

    await user.click(screen.getAllByRole('button', { name: '軽い' })[0]); // フォームをdirtyにする
    await user.click(screen.getByRole('button', { name: '保存する' }));

    expect(await screen.findByText('home-stub')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
