const INK = 'var(--c-ink)';
const GRID = 'color-mix(in srgb, var(--c-ink) 12%, transparent)';
const W = 560;
const H = 230;
const PAD = { left: 44, right: 18, top: 18, bottom: 38 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;

/** 正确率趋势：最近作答按时间分桶后的折线，y 轴固定 0–100%。 */
export function TrendChart({ points }: { points: Array<{ label: string; value: number }> }) {
  const sx = (i: number) =>
    points.length === 1 ? PAD.left + INNER_W / 2 : PAD.left + (i / (points.length - 1)) * INNER_W;
  const sy = (v: number) => PAD.top + INNER_H - (v / 100) * INNER_H;
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(i).toFixed(1)},${sy(p.value).toFixed(1)}`).join(' ');
  const area =
    points.length > 1
      ? `${line} L${sx(points.length - 1).toFixed(1)},${sy(0)} L${sx(0).toFixed(1)},${sy(0)} Z`
      : null;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="最近作答的正确率趋势">
      {[0, 25, 50, 75, 100].map((v) => (
        <g key={v}>
          <line x1={PAD.left} x2={W - PAD.right} y1={sy(v)} y2={sy(v)} stroke={GRID} strokeWidth={1} />
          <text x={PAD.left - 8} y={sy(v) + 4} textAnchor="end" fontSize={10.5} fill={INK} fillOpacity={0.68} fontFamily="var(--font-mono)">
            {v}%
          </text>
        </g>
      ))}
      <line x1={PAD.left} x2={W - PAD.right} y1={sy(0)} y2={sy(0)} stroke={INK} strokeOpacity={0.5} strokeWidth={1.4} />

      {area && <path d={area} fill="var(--c-mint)" fillOpacity={0.18} stroke="none" />}
      {points.length > 1 && (
        <path d={line} fill="none" stroke="var(--c-leaf)" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />
      )}
      {points.map((p, i) => (
        <g key={`${p.label}-${i}`}>
          <circle cx={sx(i)} cy={sy(p.value)} r={4.5} fill="var(--c-card)" stroke="var(--c-leaf)" strokeWidth={2}>
            <title>{`第 ${p.label} 次作答：正确率 ${p.value}%`}</title>
          </circle>
          <text x={sx(i)} y={H - 12} textAnchor="middle" fontSize={10.5} fill={INK} fillOpacity={0.68} fontFamily="var(--font-mono)">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}