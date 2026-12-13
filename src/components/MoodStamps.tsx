// 気分スタンプの絵柄は仮(差し替え容易なようにこの配列1箇所にまとめている)
const MOOD_STAMPS = [
  { value: 1, emoji: '😣', label: 'つらい' },
  { value: 2, emoji: '😕', label: 'いまいち' },
  { value: 3, emoji: '😐', label: 'ふつう' },
  { value: 4, emoji: '🙂', label: '良い' },
  { value: 5, emoji: '😄', label: 'とても良い' },
] as const;

type Mood = 1 | 2 | 3 | 4 | 5;

interface MoodStampsProps {
  value: Mood | null;
  onChange: (value: Mood | null) => void;
}

export function MoodStamps({ value, onChange }: MoodStampsProps) {
  return (
    <div role="group" aria-label="今日の気分" style={{ display: 'flex', gap: 6, justifyContent: 'space-between' }}>
      {MOOD_STAMPS.map((m) => {
        const selected = value === m.value;
        return (
          <button
            key={m.value}
            type="button"
            aria-pressed={selected}
            aria-label={m.label}
            onClick={() => onChange(selected ? null : m.value)}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
              minHeight: 'var(--tap-min)',
              border: selected ? '2px solid var(--color-accent)' : '1px solid var(--color-line)',
              borderRadius: 'var(--radius-button)',
              background: selected ? 'var(--color-accent-soft)' : 'var(--color-surface)',
              cursor: 'pointer',
              padding: '6px 2px',
            }}
          >
            <span style={{ fontSize: 22 }} aria-hidden="true">
              {m.emoji}
            </span>
            <span style={{ fontSize: 10, color: selected ? 'var(--color-accent)' : 'var(--color-sub)' }}>
              {m.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
