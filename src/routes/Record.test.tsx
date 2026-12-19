import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { db } from '../db/schema';
import { addMedication } from '../db/medications';
import { getRecord } from '../db/records';
import { Record } from './Record';
import { todayStr } from '../lib/date';

beforeEach(async () => {
  await db.dailyRecords.clear();
  await db.medications.clear();
  await db.medicationLogs.clear();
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
  it('saves selected symptoms, period/flow, discharge, mood, maintenance and memo', async () => {
    const user = userEvent.setup();
    renderRecord();

    const symptomGroup = within(await screen.findByRole('group', { name: '症状' }));
    await user.click(symptomGroup.getByRole('button', { name: 'ホットフラッシュ' }));
    await user.click(symptomGroup.getByRole('button', { name: '寒気' }));

    await user.click(screen.getByRole('button', { name: 'あり' }));
    const flowGroup = within(screen.getByRole('group', { name: '出血量' }));
    await user.click(flowGroup.getByRole('button', { name: '多い' }));

    const dischargeGroup = within(screen.getByRole('group', { name: 'おりもの' }));
    await user.click(dischargeGroup.getByRole('button', { name: '普通' }));

    await user.click(screen.getByRole('button', { name: 'つらい' }));

    const maintenanceGroup = within(screen.getByRole('group', { name: 'メンテナンス' }));
    await user.click(maintenanceGroup.getByRole('button', { name: '整体' }));

    await user.click(screen.getByRole('checkbox', { name: '備考を書く' }));
    const memo = screen.getByLabelText('備考');
    await user.type(memo, 'しんどい一日だった');

    await user.click(screen.getByRole('button', { name: '保存する' }));

    await waitFor(async () => {
      const rec = await getRecord(todayStr());
      expect(rec.symptoms).toEqual(['hotflash', 'chills']);
      expect(rec.period).toBe('yes');
      expect(rec.flow).toBe(3);
      expect(rec.discharge).toBe(2);
      expect(rec.mood).toBe(1);
      expect(rec.maintenance).toEqual(['bodywork']);
      expect(rec.memo).toBe('しんどい一日だった');
    });
  });

  it('records 寒気 as a symptom and おりもの independently of 月経', async () => {
    const user = userEvent.setup();
    renderRecord();

    const symptomGroup = within(await screen.findByRole('group', { name: '症状' }));
    await user.click(symptomGroup.getByRole('button', { name: '寒気' }));

    const dischargeGroup = within(screen.getByRole('group', { name: 'おりもの' }));
    await user.click(dischargeGroup.getByRole('button', { name: 'なし' }));

    await user.click(screen.getByRole('button', { name: '保存する' }));

    await waitFor(async () => {
      const rec = await getRecord(todayStr());
      expect(rec.symptoms).toEqual(['chills']);
      expect(rec.discharge).toBe(0);
      expect(rec.period).toBeNull();
    });
  });

  it('toggling a symptom twice clears it', async () => {
    const user = userEvent.setup();
    renderRecord();

    const symptomGroup = within(await screen.findByRole('group', { name: '症状' }));
    const button = symptomGroup.getByRole('button', { name: 'ホットフラッシュ' });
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

    const symptomGroup = within(await screen.findByRole('group', { name: '症状' }));
    await user.click(symptomGroup.getByRole('button', { name: 'ホットフラッシュ' })); // フォームをdirtyにする
    await user.click(screen.getByRole('button', { name: '保存する' }));

    expect(await screen.findByText('home-stub')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('shows a link to settings when no medications are registered', async () => {
    renderRecord();
    expect(await screen.findByText('設定で追加')).toBeInTheDocument();
  });

  it('lists registered medications and toggles taken state', async () => {
    await addMedication({ name: 'ホルモン補充療法', times: ['08:00'] });
    const user = userEvent.setup();
    renderRecord();

    const checkbox = await screen.findByRole('checkbox', { name: /ホルモン補充療法/ });
    expect(checkbox).not.toBeChecked();
    await user.click(checkbox);
    await waitFor(() => expect(checkbox).toBeChecked());
  });
});
