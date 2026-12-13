import { Compass, Download, Eye, EyeOff, Minus, Play, Plus } from 'lucide-react';
import { journey, type JourneyStop } from '../../content/journey';
import { site } from '../../content/site';
import { formatNm } from '../../lib/format';
import { DEPTH_MAX, DEPTH_MIN, type JourneyHud as Hud } from '../../three/journey/JourneyScene';

const RULER_MARKS = [
  { d: 2, label: '厘米' },
  { d: 3, label: '毫米' },
  { d: 5, label: '微米' },
  { d: 7, label: '纳米' },
];

interface Props {
  hud: Hud;
  stop: JourneyStop;
  stopIndex: number;
  free: boolean;
  depth: number;
  labelsOn: boolean;
  canReplay: boolean;
  onToggleFree: () => void;
  onZoom: (factor: number) => void;
  onDepth: (depth: number) => void;
  onJump: (index: number) => void;
  onToggleLabels: () => void;
  onPoster: () => void;
  onReplay: () => void;
}

/** 右上角常驻的“当前尺度”标尺与旅程控制。 */
export function JourneyHud({
  hud,
  stop,
  stopIndex,
  free,
  depth,
  labelsOn,
  canReplay,
  onToggleFree,
  onZoom,
  onDepth,
  onJump,
  onToggleLabels,
  onPoster,
  onReplay,
}: Props) {
  const iconButton = 'riso-pill ink-press grid h-11 w-11 place-items-center bg-card sm:h-8 sm:w-8';
  return (
    <div
      className="hud pointer-events-auto absolute left-3 right-3 top-3 z-20 p-2.5 sm:right-auto sm:w-[340px]"
      role="group"
      aria-label={journey.hud.currentScale}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/70">
          {journey.hud.currentScale}
        </span>
        <span className="font-mono text-[10px] text-ink/70">
          {journey.hud.viewHeight} {formatNm(hud.viewNm)}
        </span>
      </div>

      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="font-display text-lg font-bold leading-none">{stop.title}</span>
        <span className="font-mono text-xs font-medium">{stop.sizeDisplay}</span>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <div
          className="h-2.5 shrink-0 border-2 border-ink bg-butter"
          style={{ width: Math.max(24, Math.round(hud.barPx)) }}
          aria-hidden="true"
        />
        <span className="font-mono text-xs font-semibold">{formatNm(hud.barNm)}</span>
      </div>

      {/* 对数标尺：每格十倍 */}
      <div className="relative mt-3 hidden h-7 sm:block" aria-hidden="true">
        <div className="absolute inset-x-0 top-1 h-2 rounded-full border-2 border-ink bg-card" />
        {RULER_MARKS.map((mark) => (
          <div
            key={mark.d}
            className="absolute top-0 -translate-x-1/2"
            style={{ left: `${((mark.d - DEPTH_MIN) / (DEPTH_MAX - DEPTH_MIN)) * 100}%` }}
          >
            <div className="mx-auto h-4 w-[2px] bg-ink/50" />
            <span className="mt-0.5 block whitespace-nowrap font-mono text-[9px] text-ink/70">{mark.label}</span>
          </div>
        ))}
        <div
          className="absolute top-0 -translate-x-1/2 transition-[left] duration-150"
          style={{ left: `${((hud.depth - DEPTH_MIN) / (DEPTH_MAX - DEPTH_MIN)) * 100}%` }}
        >
          <div className="mx-auto h-5 w-3 rounded-full border-2 border-ink bg-coral" />
        </div>
      </div>

      {free && (
        <div className="mt-2">
          <label className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/70">
              {journey.hud.depth}
            </span>
            <input
              type="range"
              min={DEPTH_MIN}
              max={DEPTH_MAX}
              step={0.01}
              value={depth}
              onChange={(e) => onDepth(Number(e.target.value))}
              aria-label={journey.hud.depth}
              className="h-6 min-w-0 flex-1 accent-coral"
            />
          </label>
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleFree}
          aria-pressed={free}
          data-active={free}
          className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-card px-2.5 text-xs font-semibold sm:min-h-0 sm:py-1.5"
        >
          <Compass className="h-3.5 w-3.5" />
          {free ? site.ui.scrollDrive : site.ui.freeExplore}
        </button>
        <button
          type="button"
          onClick={() => onZoom(1.3)}
          aria-label={journey.hud.zoomOut}
          className={iconButton}
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onZoom(0.77)}
          aria-label={journey.hud.zoomIn}
          className={iconButton}
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onToggleLabels}
          aria-pressed={labelsOn}
          aria-label={labelsOn ? site.ui.textEquivalent : site.ui.textEquivalent}
          title="标签"
          className={`${iconButton} teacher-hide`}
        >
          {labelsOn ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onPoster}
          aria-label={site.ui.poster}
          title={site.ui.poster}
          className={`${iconButton} teacher-hide`}
        >
          <Download className="h-4 w-4" />
        </button>
        {canReplay && (
          <button
            type="button"
            onClick={onReplay}
            aria-label={site.ui.replayIntro}
            title={site.ui.replayIntro}
            className={`${iconButton} teacher-hide`}
          >
            <Play className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 站点导航 */}
      <div className="mt-2 flex items-center gap-1" role="group" aria-label={journey.hud.stops}>
        {journey.stops.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onJump(i)}
            aria-label={`${journey.hud.stops} ${i + 1}：${s.title}`}
            aria-current={i === stopIndex ? 'step' : undefined}
            className={`h-11 min-w-0 flex-1 rounded-full border-2 border-ink font-mono text-[10px] font-medium transition-colors sm:h-8 ${
              i === stopIndex ? 'bg-coral on-accent' : 'bg-card hover:bg-butter/60'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
