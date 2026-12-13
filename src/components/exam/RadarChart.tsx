export interface RadarDatum {
  label: string;
  /** 0–100；null 表示这个维度还没有作答记录。 */
  rate: number | null;
  total: number;
}

const INK = 'var(--c-ink)';
const SIZE = 300;
const C = SIZE / 2;
const R = 96;

/** 知识点雷达图：三大考点 + 曲线分析，四轴均为正确率。 */
export function RadarChart({ data }: { data: RadarDatum[] }) {
  const n = data.length;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const point = (i: number, r: number) => ({
    x: C + Math.cos(angle(i)) * r,
    y: C + Math.sin(angle(i)) * r,
  });
  const polygon = (fraction: number) =>
    data.map((_, i) => {
      const p = point(i, R * fraction);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
  const shape = data
    .map((d, i) => {
      const p = point(i, (R * (d.rate ?? 0)) / 100);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto h-auto w-full max-w-[340px]" role="img" aria-label="各考点正确率雷达图">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={polygon(f)} fill="none" stroke={INK} strokeOpacity={f === 1 ? 0.35 : 0.12} strokeWidth={1} />
      ))}
      {data.map((_, i) => {
        const p = point(i, R);
        return <line key={i} x1={C} y1={C} x2={p.x} y2={p.y} stroke={INK} strokeOpacity={0.14} strokeWidth={1} />;
      })}

      <polygon points={shape} fill="var(--c-mint)" fillOpacity={0.32} stroke="var(--c-leaf)" strokeWidth={2.4} strokeLinejoin="round" />
      {data.map((d, i) => {
        const p = point(i, (R * (d.rate ?? 0)) / 100);
        return (
          <circle key={d.label} cx={p.x} cy={p.y} r={4} fill="var(--c-leaf)" stroke="var(--c-card)" strokeWidth={1.5}>
            <title>{`${d.label}：${d.rate === null ? '暂无作答' : `正确率 ${d.rate}%`}，作答 ${d.total} 次`}</title>
          </circle>
        );
      })}

      {data.map((d, i) => {
        const p = point(i, R + 26);
        const cos = Math.cos(angle(i));
        const anchor = cos > 0.35 ? 'start' : cos < -0.35 ? 'end' : 'middle';
        return (
          <g key={`label-${d.label}`}>
            <text x={p.x} y={p.y} textAnchor={anchor} fontSize={12.5} fontWeight={600} fill={INK}>
              {d.label}
            </text>
            <text x={p.x} y={p.y + 15} textAnchor={anchor} fontSize={11} fill={INK} fillOpacity={0.68} fontFamily="var(--font-mono)">
              {d.rate === null ? '未练' : `${d.rate}% · ${d.total}次`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}