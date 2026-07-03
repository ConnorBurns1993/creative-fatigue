/**
 * Minimal inline SVG sparkline for an EPC series. No chart library — just a
 * polyline plus an optional peak dot and a baseline, sized to fit a card.
 */

interface SparklineProps {
  values: number[];
  /** Index to mark (e.g. the peak rolling-EPC day). */
  peakIndex?: number | null;
  color?: string;
  width?: number;
  height?: number;
}

export default function Sparkline({
  values,
  peakIndex = null,
  color = "currentColor",
  width = 220,
  height = 48,
}: SparklineProps) {
  const clean = values.filter((v) => Number.isFinite(v));
  if (clean.length < 2) {
    return <div className="text-xs text-zinc-400">not enough data</div>;
  }

  const pad = 4;
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const span = max - min || 1;

  const x = (i: number) => pad + (i / (values.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);

  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
      role="img"
      aria-label="EPC trend"
      // Neon glow to match the cyberpunk logo — layered drop-shadows in the line color.
      style={{ filter: `drop-shadow(0 0 1.5px ${color}) drop-shadow(0 0 4px ${color})` }}
    >
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
      {peakIndex !== null && peakIndex >= 0 && peakIndex < values.length && (
        <circle cx={x(peakIndex)} cy={y(values[peakIndex])} r={2.75} fill={color} />
      )}
      {/* current-day endpoint dot */}
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r={2.75} fill={color} />
    </svg>
  );
}
