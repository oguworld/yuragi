import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TUTORIAL_STEPS } from '../config/tutorial';
import { TutorialModal } from './TutorialModal';

describe('TutorialModal', () => {
  it('starts on the first step and steps through to the last with 次へ/戻る', async () => {
    const user = userEvent.setup();
    render(<TutorialModal onClose={() => {}} />);

    expect(screen.getByRole('heading', { name: TUTORIAL_STEPS[0].title })).toBeInTheDocument();

    for (let i = 1; i < TUTORIAL_STEPS.length; i++) {
      await user.click(screen.getByRole('button', { name: '次へ' }));
      expect(screen.getByRole('heading', { name: TUTORIAL_STEPS[i].title })).toBeInTheDocument();
    }

    // 最後のステップでは「次へ」ではなく「閉じる」になる
    expect(screen.queryByRole('button', { name: '次へ' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '閉じる' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '戻る' }));
    expect(screen.getByRole('heading', { name: TUTORIAL_STEPS[TUTORIAL_STEPS.length - 2].title })).toBeInTheDocument();
  });

  it('jumps to a step via its dot', async () => {
    const user = userEvent.setup();
    render(<TutorialModal onClose={() => {}} />);

    const lastStep = TUTORIAL_STEPS[TUTORIAL_STEPS.length - 1];
    await user.click(screen.getByRole('button', { name: new RegExp(lastStep.title) }));
    expect(screen.getByRole('heading', { name: lastStep.title })).toBeInTheDocument();
  });

  it('calls onClose when closed or skipped', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<TutorialModal onClose={onClose} />);

    await user.click(screen.getByRole('button', { name: 'スキップ' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
