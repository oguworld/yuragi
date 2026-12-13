export interface LineChartPoint {
  label: string;
  value: number | null;
}

interface LineChartProps {
  data: LineChartPoint[];
  ariaLabel: string;
  maxValue?: number;
}

const HEIGHT = 100;
const POINT_GAP = 20;

export function LineChart({ data, ariaLabel, maxValue = 3 }: LineChartProps) {
  const width = Math.max(200, (data.length - 1) * POINT_GAP + 20);
  const toX = (i: number) => 10 + i * POINT_GAP;
  const toY = (v: number) => HEIGHT - (v / maxValue) * HEIGHT;

  const segments: { x: number; y: number }[][] = [];
  let current: { x: number; y: number }[] = [];
  data.forEach((d, i) => {
    if (d.value === null) {
      if (current.length) {
        segments.push(current);
        current = [];
      }
      return;
    }
    current.push({ x: toX(i), y: toY(d.value) });
  });
  if (current.length) segments.push(current);

  const labelStep = Math.max(1, Math.ceil(data.length / 7));

  return (
    <svg
      role="img"
      aria-label={ariaLabel}
      viewBox={`0 0 ${width} ${HEIGHT + 20}`}
      style={{ width: '100%', height: 'auto' }}
    >
      <line x1={10} y1={HEIGHT} x2={width - 10} y2={HEIGHT} stroke="var(--color-line)" strokeWidth={1} />
      {segments.map((seg, i) => (
        <polyline
          key={i}
          points={seg.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      {data.map(
        (d, i) =>
          d.value !== null && (
            <circle key={i} cx={toX(i)} cy={toY(d.value)} r={2.5} fill="var(--color-accent)" />
          ),
      )}
      {data.map(
        (d, i) =>
          i % labelStep === 0 && (
            <text key={`label-${i}`} x={toX(i)} y={HEIGHT + 14} textAnchor="middle" fontSize="9" fill="var(--color-sub)">
              {d.label}
            </text>
          ),
      )}
    </svg>
  );
}
