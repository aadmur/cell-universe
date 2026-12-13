import type { ChartSpec, Tint } from '../../content/types';

/** 图表配色：全部走主题 CSS 变量，孔版纸感与微观剧场双主题都可读。 */
const TINTS: Record<Tint | 'ink', string> = {
  coral: 'var(--c-coral)',
  mint: 'var(--c-mint)',
  butter: 'var(--c-butter)',
  leaf: 'var(--c-leaf)',
  lavender: 'var(--c-lavender, #a78bda)',
  ink: 'var(--c-ink)',
};

const INK = 'var(--c-ink)';
const GRID = 'color-mix(in srgb, var(--c-ink) 12%, transparent)';
const AXIS = 'color-mix(in srgb, var(--c-ink) 60%, transparent)';

const W = 660;
const H = 400;
const PAD = { left: 62, right: 22, top: 40, bottom: 56 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;

const tickText = (v: number): string => `${Number(v.toFixed(2))}`;

/**
 * ChartSpec 的程序化 SVG 渲染：坐标轴、tick、网格、序列、marker 与图例。
 * 曲线题与柱状图共用坐标换算，y 域支持负值（如净光合速率）。
 */
export function ExamChart({ spec }: { spec: ChartSpec }) {
  const [x0, x1] = spec.xDomain;
  const [y0, y1] = spec.yDomain;
  const xSpan = x1 - x0 || 1;
  const ySpan = y1 - y0 || 1;
  const sx = (x: number) => PAD.left + ((x - x0) / xSpan) * INNER_W;
  const sy = (y: number) => PAD.top + INNER_H - ((y - y0) / ySpan) * INNER_H;
  const baseY = sy(Math.max(y0, Math.min(y1, 0)));

  const isBar = spec.kind === 'bar' && spec.bars && spec.bars.length > 0;

  return (
    <figure className="mt-3 rounded-[12px] border-2 border-ink/25 bg-paper/60 p-2 sm:p-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={spec.caption}
        preserveAspectRatio="xMidYMid meet"
      >
        <title>{spec.caption}</title>

        {/* 网格与 tick */}
        {spec.yTicks.map((t) => (
          <g key={`y-${t}`}>
            <line x1={PAD.left} x2={W - PAD.right} y1={sy(t)} y2={sy(t)} stroke={GRID} strokeWidth={1} />
            <text
              x={PAD.left - 8}
              y={sy(t) + 4}
              textAnchor="end"
              fontSize={11}
              fill={INK}
              fillOpacity={0.72}
              fontFamily="var(--font-mono)"
            >
              {tickText(t)}
            </text>
          </g>
        ))}
        {!isBar &&
          spec.xTicks.map((t) => (
            <g key={`x-${t}`}>
              <line x1={sx(t)} x2={sx(t)} y1={PAD.top} y2={PAD.top + INNER_H} stroke={GRID} strokeWidth={1} />
              <text
                x={sx(t)}
                y={PAD.top + INNER_H + 20}
                textAnchor="middle"
                fontSize={11}
                fill={INK}
                fillOpacity={0.72}
                fontFamily="var(--font-mono)"
              >
                {tickText(t)}
              </text>
            </g>
          ))}

        {/* 坐标轴与零线 */}
        <line x1={PAD.left} x2={W - PAD.right} y1={baseY} y2={baseY} stroke={AXIS} strokeWidth={1.6} />
        <line
          x1={PAD.left}
          x2={PAD.left}
          y1={PAD.top}
          y2={PAD.top + INNER_H}
          stroke={AXIS}
          strokeWidth={1.6}
        />
        {!isBar && y0 < 0 && <text x={PAD.left - 8} y={baseY - 6} textAnchor="end" fontSize={10} fill={INK} fillOpacity={0.6} fontFamily="var(--font-mono)">0</text>}

        {/* 轴标题 */}
        <text
          x={PAD.left + INNER_W / 2}
          y={H - 10}
          textAnchor="middle"
          fontSize={12}
          fill={INK}
          fillOpacity={0.85}
        >
          {spec.xLabel}
        </text>
        <text
          transform={`translate(18 ${PAD.top + INNER_H / 2}) rotate(-90)`}
          textAnchor="middle"
          fontSize={12}
          fill={INK}
          fillOpacity={0.85}
        >
          {spec.yLabel}
        </text>

        {/* 曲线序列 */}
        {!isBar &&
          spec.series.map((s) => {
            const d = s.points
              .map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(2)},${sy(p.y).toFixed(2)}`)
              .join(' ');
            return (
              <path
                key={s.label}
                d={d}
                fill="none"
                stroke={TINTS[s.color]}
                strokeWidth={2.6}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={s.dashed ? '7 5' : undefined}
              />
            );
          })}

        {/* 柱状图 */}
        {isBar &&
          spec.bars!.map((bar, i) => {
            const band = INNER_W / spec.bars!.length;
            const width = Math.min(86, band * 0.52);
            const cx = PAD.left + band * i + band / 2;
            const top = sy(bar.value);
            return (
              <g key={bar.label}>
                <title>{`${bar.label}：${bar.value}${bar.note ? `，${bar.note}` : ''}`}</title>
                <rect
                  x={cx - width / 2}
                  y={top}
                  width={width}
                  height={Math.max(0, baseY - top)}
                  rx={5}
                  fill={TINTS[bar.color]}
                  stroke={INK}
                  strokeOpacity={0.65}
                  strokeWidth={1.4}
                />
                <text x={cx} y={top - 8} textAnchor="middle" fontSize={12} fontWeight={600} fill={INK} fontFamily="var(--font-mono)">
                  {tickText(bar.value)}
                </text>
                <text x={cx} y={PAD.top + INNER_H + 22} textAnchor="middle" fontSize={12} fill={INK} fillOpacity={0.85}>
                  {bar.label}
                </text>
              </g>
            );
          })}

        {/* marker：参考点 + 竖直虚线 + 标签（描边文字保证压线可读） */}
        {!isBar &&
          spec.markers?.map((m) => {
            const mx = sx(m.x);
            const my = sy(m.y);
            const anchor = mx > PAD.left + INNER_W * 0.68 ? 'end' : mx < PAD.left + INNER_W * 0.2 ? 'start' : 'middle';
            const labelY = my - 14 < PAD.top + 12 ? my + 24 : my - 14;
            return (
              <g key={`${m.label}-${m.x}`}>
                <line
                  x1={mx}
                  x2={mx}
                  y1={my}
                  y2={PAD.top + INNER_H}
                  stroke={INK}
                  strokeOpacity={0.35}
                  strokeWidth={1.2}
                  strokeDasharray="4 4"
                />
                <circle cx={mx} cy={my} r={4.5} fill="var(--c-card)" stroke={INK} strokeWidth={1.8} />
                <text
                  x={mx}
                  y={labelY}
                  textAnchor={anchor}
                  fontSize={11.5}
                  fontWeight={600}
                  fill={INK}
                  stroke="var(--c-card)"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {m.label}
                </text>
              </g>
            );
          })}

        {/* 图例：多序列曲线必备，单序列也标注名称 */}
        {!isBar &&
          (() => {
            let cursor = PAD.left + 2;
            return spec.series.map((s) => {
              const width = 26 + 6 + s.label.length * 12 + 18;
              const node = (
                <g key={`legend-${s.label}`} transform={`translate(${cursor} 16)`}>
                  <line
                    x1={0}
                    x2={24}
                    y1={0}
                    y2={0}
                    stroke={TINTS[s.color]}
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeDasharray={s.dashed ? '6 4' : undefined}
                  />
                  <text x={32} y={4} fontSize={12} fill={INK} fillOpacity={0.88}>
                    {s.label}
                  </text>
                </g>
              );
              cursor += width;
              return node;
            });
          })()}
      </svg>
      <figcaption className="mt-1 text-center font-mono text-[11px] leading-relaxed text-ink/70">
        {spec.caption}
      </figcaption>
    </figure>
  );
}