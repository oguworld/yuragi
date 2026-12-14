import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BreathingGuide } from './BreathingGuide';

async function tick(seconds: number) {
  for (let i = 0; i < seconds; i++) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
  }
}

describe('BreathingGuide', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down through inhale, then switches to exhale', async () => {
    render(<BreathingGuide />);

    expect(screen.getByText('準備ができたら始めてください')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '呼吸ガイドを始める' }));
    expect(screen.getByText('吸って(4)')).toBeInTheDocument();

    await tick(1);
    expect(screen.getByText('吸って(3)')).toBeInTheDocument();

    await tick(4); // 吸う(4秒)が終わり、吐く(6秒)に切り替わる
    expect(screen.getByText('吐いて(5)')).toBeInTheDocument();
  });

  it('returns to idle after 60 seconds without manual stop', async () => {
    render(<BreathingGuide />);
    fireEvent.click(screen.getByRole('button', { name: '呼吸ガイドを始める' }));

    await tick(60);

    expect(screen.getByText('準備ができたら始めてください')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '呼吸ガイドを始める' })).toBeInTheDocument();
  });

  it('can be stopped manually before 60 seconds', () => {
    render(<BreathingGuide />);
    fireEvent.click(screen.getByRole('button', { name: '呼吸ガイドを始める' }));
    fireEvent.click(screen.getByRole('button', { name: '終了する' }));

    expect(screen.getByText('準備ができたら始めてください')).toBeInTheDocument();
  });
});
