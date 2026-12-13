export interface BarChartDatum {
  label: string;
  value: number;
  highlight?: boolean;
}

interface BarChartProps {
  data: BarChartDatum[];
  ariaLabel: string;
}

const CHART_HEIGHT = 96;
const BAR_WIDTH = 28;
const GAP = 10;

export function BarChart({ data, ariaLabel }: BarChartProps) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const width = data.length * (BAR_WIDTH + GAP);

  return (
    <svg
      role="img"
      aria-label={ariaLabel}
      viewBox={`0 0 ${width} ${CHART_HEIGHT + 20}`}
      style={{ width: '100%', height: 'auto' }}
    >
      {data.map((d, i) => {
        const barHeight = (d.value / max) * CHART_HEIGHT;
        const x = i * (BAR_WIDTH + GAP) + GAP / 2;
        const y = CHART_HEIGHT - barHeight;
        return (
          <g key={`${d.label}-${i}`}>
            <rect
              x={x}
              y={y}
              width={BAR_WIDTH}
              height={Math.max(barHeight, 2)}
              rx={4}
              fill={d.highlight ? 'var(--color-accent)' : 'var(--color-accent-tint)'}
            />
            <text
              x={x + BAR_WIDTH / 2}
              y={CHART_HEIGHT + 14}
              textAnchor="middle"
              fontSize="10"
              fill={d.highlight ? 'var(--color-accent)' : 'var(--color-sub)'}
              fontWeight={d.highlight ? 700 : 400}
            >
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
