import { useEffect, useState } from 'react';

const INHALE_SECONDS = 4;
const EXHALE_SECONDS = 6;
const CYCLE_SECONDS = INHALE_SECONDS + EXHALE_SECONDS;
const TOTAL_SECONDS = 60;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);
  return reduced;
}

export function BreathingGuide() {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const reducedMotion = usePrefersReducedMotion();

  // 60秒経過したら自然に停止状態として扱う(setRunning(false)をeffectから呼ぶ必要をなくすため、
  // 「有効かどうか」はrunningとelapsedの組み合わせから毎回導出する)
  const isActive = running && elapsed < TOTAL_SECONDS;

  useEffect(() => {
    if (!isActive) return;
    const timer = setTimeout(() => setElapsed((e) => e + 1), 1000);
    return () => clearTimeout(timer);
  }, [isActive, elapsed]);

  function handleStart() {
    setElapsed(0);
    setRunning(true);
  }

  function handleStop() {
    setRunning(false);
    setElapsed(0);
  }

  const cyclePos = elapsed % CYCLE_SECONDS;
  const phase: 'inhale' | 'exhale' = cyclePos < INHALE_SECONDS ? 'inhale' : 'exhale';
  const countdown = phase === 'inhale' ? INHALE_SECONDS - cyclePos : CYCLE_SECONDS - cyclePos;
  const remaining = TOTAL_SECONDS - elapsed;

  return (
    <div style={{ textAlign: 'center' }}>
      <p className="notice" style={{ marginTop: 0 }}>
        1分間、ゆっくりとした呼吸をガイドします。
      </p>

      {isActive && !reducedMotion && (
        <div
          key={Math.floor(elapsed / CYCLE_SECONDS)}
          aria-hidden="true"
          className={`breathing-circle breathing-circle--${phase}`}
        />
      )}

      <p role="status" aria-live="polite" style={{ fontSize: 20, fontWeight: 700, margin: '16px 0 4px' }}>
        {isActive ? `${phase === 'inhale' ? '吸って' : '吐いて'}(${countdown})` : '準備ができたら始めてください'}
      </p>
      {isActive && <p className="notice">残り{remaining}秒</p>}

      <button
        type="button"
        className="btn btn-primary"
        style={{ marginTop: 16 }}
        onClick={isActive ? handleStop : handleStart}
      >
        {isActive ? '終了する' : '呼吸ガイドを始める'}
      </button>
    </div>
  );
}
