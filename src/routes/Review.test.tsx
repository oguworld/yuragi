import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { db } from '../db/schema';
import { saveRecord } from '../db/records';
import { Review } from './Review';
import { addDays, todayStr } from '../lib/date';

beforeEach(async () => {
  await db.dailyRecords.clear();
});

function baseRecord(date: string, patch: Partial<Parameters<typeof saveRecord>[0]> = {}) {
  return {
    date,
    symptoms: {},
    hotflashCount: 0,
    headacheCount: 0,
    palpitationCount: 0,
    period: null,
    flow: null,
    mood: null,
    memo: '',
    updatedAt: 0,
    ...patch,
  };
}

function renderReview() {
  const router = createMemoryRouter(
    [
      { path: '/review', element: <Review /> },
      { path: '/record', element: <div>record-stub</div> },
    ],
    { initialEntries: ['/review'] },
  );
  render(<RouterProvider router={router} />);
}

describe('Review screen', () => {
  it('shows an empty-state message when fewer than 3 records exist in the period', async () => {
    renderReview();
    expect(await screen.findByText('記録がたまるとここに表示されます。')).toBeInTheDocument();
  });

  it('shows the trend graph and summary once enough records exist', async () => {
    const today = todayStr();
    await saveRecord(baseRecord(addDays(today, -2), { symptoms: { hotflash: 1 } }));
    await saveRecord(baseRecord(addDays(today, -1), { symptoms: { hotflash: 2 } }));
    await saveRecord(baseRecord(today, { symptoms: { hotflash: 3 } }));

    renderReview();

    expect(await screen.findByText('期間内の平均: 2.0(0=なし〜3=重い)')).toBeInTheDocument();
    expect(screen.getByText('期間内の最大: 重い')).toBeInTheDocument();
  });

  it('filters the graph to a single symptom when a chip is selected', async () => {
    const user = userEvent.setup();
    const today = todayStr();
    await saveRecord(baseRecord(addDays(today, -2), { symptoms: { hotflash: 3, sleep: 1 } }));
    await saveRecord(baseRecord(addDays(today, -1), { symptoms: { sleep: 1 } }));
    await saveRecord(baseRecord(today, { symptoms: { sleep: 1 } }));

    renderReview();
    // デフォルト(すべて)は各日の最大段階: 3, 1, 1 の平均
    await screen.findByText('期間内の平均: 1.7(0=なし〜3=重い)');

    await user.click(screen.getByRole('button', { name: '睡眠の質' }));
    expect(await screen.findByText('期間内の平均: 1.0(0=なし〜3=重い)')).toBeInTheDocument();
  });
});
