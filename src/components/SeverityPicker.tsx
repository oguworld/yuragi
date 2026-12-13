import type { Severity } from '../db/types';
import { SEVERITY_LABELS } from '../db/types';

interface SeverityPickerProps {
  label: string;
  value: Severity | undefined;
  onChange: (value: Severity | undefined) => void;
}

const LEVELS: Severity[] = [0, 1, 2, 3];

export function SeverityPicker({ label, value, onChange }: SeverityPickerProps) {
  return (
    <div style={{ marginBottom: 16 }}>
      <p style={{ margin: '0 0 8px', fontWeight: 700 }}>{label}</p>
      <div role="group" aria-label={label} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            className="chip"
            aria-pressed={value === level}
            onClick={() => onChange(value === level ? undefined : level)}
          >
            {SEVERITY_LABELS[level]}
          </button>
        ))}
      </div>
    </div>
  );
}
