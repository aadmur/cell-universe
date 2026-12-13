import { content, type ScaleMetric } from '../content/original';

const MIN_LOG = 0;
const MAX_LOG = 5;
const CELL_NM = 40000;

function position(nm: number): number {
  const v = Math.log10(Math.max(1, nm));
  return Math.min(100, Math.max(0, ((v - MIN_LOG) / (MAX_LOG - MIN_LOG)) * 100));
}

export function ratioLabel(nm: number): string {
  if (nm <= 0) return `${content.guide.ratioPrefix} —`;
  if (Math.abs(nm - CELL_NM) < 1) return `${content.guide.ratioPrefix} 1/1`;
  if (nm > CELL_NM) return `${content.guide.ratioPrefix} ${(nm / CELL_NM).toFixed(1)} 倍`;
  const raw = CELL_NM / nm;
  if (raw < 10) return `${content.guide.ratioPrefix} ${(nm / CELL_NM).toFixed(2)}`;
  const nice =
    raw >= 1000
      ? Math.round(raw / 100) * 100
      : raw >= 100
        ? Math.round(raw / 10) * 10
        : Math.max(1, Math.round(raw));
  return `${content.guide.ratioPrefix} 1/${nice.toLocaleString('en-US')}`;
}

export function ScaleBar({ metric, also }: { metric: ScaleMetric; also: ScaleMetric[] }) {
  const pos = position(metric.nm);
  const cellPos = position(CELL_NM);

  return (
    <div className="mt-4 rounded-[12px] border-2 border-ink bg-paper p-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">
          {content.guide.scaleTitle}
        </span>
        <span className="font-mono text-sm font-medium">
          {metric.label} · {metric.display}
        </span>
      </div>

      <div className="relative mx-5 mt-4 h-12">
        <div className="absolute inset-x-0 top-3 h-2 rounded-full border-2 border-ink bg-card" />
        <div
          className="absolute top-3 h-2 rounded-full bg-butter"
          style={{ left: 0, width: `${pos}%` }}
        />
        {content.guide.scaleAxis.map((label, i) => (
          <div
            key={label}
            className="absolute top-2 -translate-x-1/2"
            style={{ left: `${(i / (content.guide.scaleAxis.length - 1)) * 100}%` }}
          >
            <div className="mx-auto h-4 w-[2px] bg-ink/45" />
            <span className="mt-1 block whitespace-nowrap font-mono text-[10px] text-ink/70">
              {label}
            </span>
          </div>
        ))}
        <div
          className="absolute top-0 -translate-x-1/2"
          style={{ left: `${pos}%` }}
          aria-hidden="true"
        >
          <div className="mx-auto h-8 w-3 rounded-full border-2 border-ink bg-butter" />
        </div>
        <div
          className="absolute top-1 -translate-x-1/2"
          style={{ left: `${cellPos}%` }}
          aria-hidden="true"
        >
          <div className="mx-auto h-6 w-[3px] bg-ink" />
        </div>
      </div>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-ink bg-butter" />
          {content.guide.scaleYou}: {metric.display}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink/75">
          <span className="h-3 w-[3px] bg-ink" />
          {content.stage.scaleReference}
        </span>
      </div>

      <p className="mt-2 font-mono text-[11px] text-ink/75">{ratioLabel(metric.nm)}</p>

      {also.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {also.map((item) => (
            <span
              key={item.label}
              className="rounded-full border-2 border-ink/25 bg-card px-2.5 py-0.5 font-mono text-[11px]"
            >
              {item.label} {item.display}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
