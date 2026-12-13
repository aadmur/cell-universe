import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, Compass, Info, SkipForward } from 'lucide-react';
import { JourneyHud } from '../components/journey/JourneyHud';
import { journey, stopDepth, type JourneyStop } from '../content/journey';
import { site } from '../content/site';
import { formatNm } from '../lib/format';
import { exportPoster } from '../lib/poster';
import { play } from '../lib/sound';
import { isReducedMotion, useAppStore } from '../store/useAppStore';
import {
  CELL_DEPTH,
  DEPTH_MAX,
  DEPTH_MIN,
  JourneyScene,
  type JourneyHandle,
  type JourneyHud as Hud,
} from '../three/journey/JourneyScene';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const STOP_DEPTHS = journey.stops.map(stopDepth);
/** 滚动分镜：第 0 屏是标本（细胞），第 1–6 屏依次是六站。 */
const KEYFRAMES = [CELL_DEPTH, ...STOP_DEPTHS];
const SECTION_COUNT = KEYFRAMES.length;

function depthAt(f: number): number {
  if (isReducedMotion()) return KEYFRAMES[clamp(Math.round(f), 0, SECTION_COUNT - 1)];
  const k = clamp(Math.floor(f), 0, SECTION_COUNT - 2);
  return lerp(KEYFRAMES[k], KEYFRAMES[k + 1], f - k);
}

function nearestStop(depth: number): number {
  let best = 0;
  for (let i = 1; i < STOP_DEPTHS.length; i++) {
    if (Math.abs(STOP_DEPTHS[i] - depth) < Math.abs(STOP_DEPTHS[best] - depth)) best = i;
  }
  return best;
}

function JourneySection() {
  const trackRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<JourneyHandle | null>(null);
  const scrollF = useRef(0);
  const filmDepth = useRef<number | null>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const filmStarted = useRef(false);
  const [hud, setHud] = useState<Hud>({ depth: CELL_DEPTH, viewNm: 46000, barNm: 10000, barPx: 110 });
  const hudRef = useRef(hud);
  hudRef.current = hud;
  const [film, setFilm] = useState(false);
  const [ready, setReady] = useState(false);
  const [labelsOn, setLabelsOn] = useState(() => window.innerWidth > 640);
  const free = useAppStore((s) => s.freeExplore);
  const depth = useAppStore((s) => s.journeyDepth);
  const theme = useAppStore((s) => s.theme);
  const navigate = useNavigate();
  const [params] = useSearchParams();

  // 滚动即推进：ScrollTrigger 把滚动位置映射成缩放深度。
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        scrollF.current = clamp(self.scroll() / window.innerHeight, 0, SECTION_COUNT - 1);
      },
    });
    return () => trigger.kill();
  }, []);

  const getDepth = useCallback(() => {
    if (filmDepth.current !== null) return filmDepth.current;
    const s = useAppStore.getState();
    return s.freeExplore ? s.journeyDepth : depthAt(scrollF.current);
  }, []);

  const skipFilm = useCallback(() => {
    timeline.current?.kill();
    timeline.current = null;
    filmDepth.current = null;
    setFilm(false);
    try {
      sessionStorage.setItem('pca-intro', '1');
    } catch {
      // 隐私模式下无法写入会话存储，忽略即可。
    }
  }, []);

  const startFilm = useCallback(() => {
    if (isReducedMotion() || useAppStore.getState().teacher) return;
    timeline.current?.kill();
    const proxy = { d: CELL_DEPTH };
    filmDepth.current = CELL_DEPTH;
    setFilm(true);
    const tl = gsap.timeline({
      onUpdate: () => {
        filmDepth.current = proxy.d;
      },
      onComplete: skipFilm,
    });
    tl.to(proxy, { d: STOP_DEPTHS[0], duration: 1.3, ease: 'power2.inOut', delay: 1.5 })
      .to(proxy, { d: STOP_DEPTHS[0], duration: 0.6 })
      .to(proxy, { d: STOP_DEPTHS[1], duration: 1.5, ease: 'power2.inOut' })
      .to(proxy, { d: STOP_DEPTHS[1], duration: 0.6 })
      .to(proxy, { d: CELL_DEPTH, duration: 2.6, ease: 'power2.inOut' });
    timeline.current = tl;
  }, [skipFilm]);

  useEffect(() => () => {
    timeline.current?.kill();
    timeline.current = null;
  }, []);

  // 叶片与组织层就绪后，自动播放一次可跳过的入场镜头。
  useEffect(() => {
    if (!ready || filmStarted.current) return;
    filmStarted.current = true;
    try {
      if (sessionStorage.getItem('pca-intro') === '1') return;
    } catch {
      // 读不到会话存储时照常播放。
    }
    if (useAppStore.getState().freeExplore) return;
    startFilm();
  }, [ready, startFilm]);

  // 入场镜头期间，任何用户输入都立即接管。
  useEffect(() => {
    if (!film) return;
    const takeOver = () => skipFilm();
    window.addEventListener('wheel', takeOver, { passive: true });
    window.addEventListener('touchstart', takeOver, { passive: true });
    window.addEventListener('keydown', takeOver);
    return () => {
      window.removeEventListener('wheel', takeOver);
      window.removeEventListener('touchstart', takeOver);
      window.removeEventListener('keydown', takeOver);
    };
  }, [film, skipFilm]);

  const scrollToStop = useCallback((index: number, smooth = true) => {
    window.scrollTo({
      top: (index + 1) * window.innerHeight,
      behavior: smooth && !isReducedMotion() ? 'smooth' : 'auto',
    });
  }, []);

  // 学习路径可以直接跳到某一站。
  useEffect(() => {
    const stop = params.get('stop');
    const index = journey.stops.findIndex((s) => s.id === stop);
    if (index >= 0) scrollToStop(index, false);
  }, [params, scrollToStop]);

  const jump = useCallback(
    (index: number) => {
      play('zoom');
      if (useAppStore.getState().freeExplore) useAppStore.getState().setJourneyDepth(STOP_DEPTHS[index]);
      else scrollToStop(index);
    },
    [scrollToStop],
  );

  // 投影模式：方向键就是遥控器。
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useAppStore.getState();
      if (!s.teacher) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        jump(Math.min(journey.stops.length - 1, nearestStop(hudRef.current.depth) + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        jump(Math.max(0, nearestStop(hudRef.current.depth) - 1));
      } else if (e.key === 'Escape') {
        s.setTeacher(false);
      } else if (e.key.toLowerCase() === 'f') {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen?.();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [jump]);

  const zoom = useCallback((factor: number) => {
    const s = useAppStore.getState();
    if (!s.freeExplore) {
      s.setJourneyDepth(hudRef.current.depth);
      s.setFreeExplore(true);
    }
    s.setJourneyDepth(clamp(useAppStore.getState().journeyDepth - Math.log10(factor), DEPTH_MIN, DEPTH_MAX));
    play('zoom');
  }, []);

  const toggleFree = useCallback(() => {
    const s = useAppStore.getState();
    if (s.freeExplore) {
      s.setFreeExplore(false);
    } else {
      s.setJourneyDepth(hudRef.current.depth);
      s.setFreeExplore(true);
    }
    play('tick');
  }, []);

  const poster = useCallback(async () => {
    const handle = sceneRef.current;
    if (!handle) return;
    const image = handle.capture(2080, 2080);
    const measure = handle.measure(2080);
    const stop = journey.stops[nearestStop(hudRef.current.depth)];
    await exportPoster({
      image,
      kicker: `${journey.kicker} · ${stop.scale}`,
      title: stop.title,
      subtitle: `${stop.sizeDisplay} · ${journey.hud.viewHeight} ${formatNm(measure.viewNm)}`,
      barNm: measure.barNm,
      barPx: measure.barPx,
      theme,
      fileName: `细胞图谱-${stop.id}.png`,
    });
  }, [theme]);

  const stopIndex = nearestStop(hud.depth);
  const stop = journey.stops[stopIndex];

  return (
    <section ref={trackRef} aria-label={journey.title} className="relative">
      <div className="sticky top-[60px] h-[calc(100dvh-60px)] w-full">
        <JourneyScene
          sceneRef={sceneRef}
          getDepth={getDepth}
          labelsOn={labelsOn}
          onHud={setHud}
          onZoom={zoom}
          onSelectStructure={(id) => navigate(id === 'overview' ? '/atlas' : `/atlas?focus=${id}`)}
          onReady={() => setReady(true)}
        />
        <div className="stage-grain pointer-events-none absolute inset-0" />
        <JourneyHud
          hud={hud}
          stop={stop}
          stopIndex={stopIndex}
          free={free}
          depth={depth}
          labelsOn={labelsOn}
          canReplay={!isReducedMotion()}
          onToggleFree={toggleFree}
          onZoom={zoom}
          onDepth={(d) => useAppStore.getState().setJourneyDepth(d)}
          onJump={jump}
          onToggleLabels={() => setLabelsOn((v) => !v)}
          onPoster={() => {
            void poster().catch(() => window.alert('海报导出未完成，请检查浏览器下载权限后重试。'));
          }}
          onReplay={startFilm}
        />

        {film && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-3">
            <div className="hud pointer-events-auto flex items-center gap-3 px-3 py-2">
              <span className="font-display text-sm font-semibold">{journey.intro.title}</span>
              <span className="hidden font-mono text-[11px] text-ink/70 sm:inline">{journey.intro.hint}</span>
              <button
                type="button"
                onClick={skipFilm}
                className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-butter px-3 text-xs font-semibold on-accent sm:min-h-0 sm:py-1.5"
              >
                <SkipForward className="h-3.5 w-3.5" />
                {site.ui.skipIntro}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="pointer-events-none relative z-10 -mt-[calc(100dvh-60px)]">
        <HeroCard
          onStart={() => scrollToStop(0)}
          onExplore={toggleFree}
          free={free}
        />
        {journey.stops.map((s, i) => (
          <StopSection key={s.id} stop={s} index={i} />
        ))}
      </div>
    </section>
  );
}

function HeroCard({ onStart, onExplore, free }: { onStart: () => void; onExplore: () => void; free: boolean }) {
  return (
    <div className="flex h-[calc(100dvh-60px)] items-end justify-center px-3 pb-4 sm:items-center sm:justify-end sm:px-6 sm:pb-0 lg:pr-10">
      <div className="riso-card pointer-events-auto max-h-[48vh] w-full max-w-[430px] overflow-y-auto p-4 sm:max-h-[calc(100dvh-100px)] sm:p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">{journey.hero.kicker}</p>
        <h1 className="mt-2 font-display text-3xl font-bold leading-[1.06] tracking-tight sm:text-4xl">
          {site.title}
        </h1>
        <p className="mt-2 font-display text-base italic leading-snug text-ink/80 sm:text-lg">{site.subtitle}</p>
        <p className="mt-3 hidden text-sm leading-relaxed text-ink/85 sm:block">{journey.hero.lead}</p>

        <dl className="mt-4 grid grid-cols-3 gap-2">
          {journey.hero.stats.map((stat) => (
            <div key={stat.label} className="rounded-[12px] border-2 border-ink bg-paper px-2.5 py-2">
              <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/70">{stat.label}</dt>
              <dd className="mt-1 font-display text-xs font-semibold leading-snug sm:text-sm">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onStart}
            className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-coral px-4 py-2 text-sm font-semibold on-accent sm:min-h-0"
          >
            <ArrowDown className="h-4 w-4" />
            {journey.hero.start}
          </button>
          <button
            type="button"
            onClick={onExplore}
            aria-pressed={free}
            data-active={free}
            className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-card px-4 py-2 text-sm font-semibold sm:min-h-0"
          >
            <Compass className="h-4 w-4" />
            {journey.hero.explore}
          </button>
        </div>

        <details className="mt-4 rounded-[12px] border-2 border-ink/20 bg-mint/20 p-3">
          <summary className="flex cursor-pointer items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em]">
            <Info className="h-3.5 w-3.5" />
            文字版说明与简化说明
          </summary>
          <p className="mt-2 text-xs leading-relaxed text-ink/85">{journey.note}</p>
          <ol className="mt-2 space-y-1 text-xs leading-relaxed text-ink/80">
            {journey.stops.map((s, i) => (
              <li key={s.id}>
                {i + 1}. {s.title}（{s.sizeDisplay}）：{s.caption}
              </li>
            ))}
          </ol>
        </details>
      </div>
    </div>
  );
}

function StopSection({ stop, index }: { stop: JourneyStop; index: number }) {
  return (
    <div
      id={`stop-${stop.id}`}
      className="flex h-[100dvh] items-end justify-center px-3 pb-4 sm:items-center sm:justify-end sm:px-6 sm:pb-0 lg:pr-10"
    >
      <article className="riso-card pointer-events-auto max-h-[46vh] w-full max-w-[430px] overflow-y-auto p-4 sm:max-h-[calc(100dvh-100px)] sm:p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">
          第 {index + 1} 站 · {stop.scale}
        </p>
        <h2 className="mt-1 flex flex-wrap items-baseline gap-x-2 font-display text-2xl font-bold leading-tight">
          {stop.title}
          <span className="font-mono text-sm font-medium text-ink/75">{stop.sizeDisplay}</span>
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/85">{stop.caption}</p>

        <div className="mt-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/70">考点</p>
          <ul className="mt-1.5 space-y-1">
            {stop.exam.map((point) => (
              <li key={point} className="flex gap-2 text-xs leading-relaxed text-ink/85">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link
          to={stop.to.href}
          className="riso-pill ink-press mt-4 inline-flex min-h-[44px] items-center gap-1.5 bg-butter px-3 py-1.5 text-xs font-semibold on-accent sm:min-h-0"
        >
          {stop.to.label}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </article>
    </div>
  );
}

function Universes() {
  const chapters = site.chapters.filter((c) => c.id !== 'journey');
  return (
    <section className="mx-auto max-w-[1280px] px-4 pt-16 lg:px-6" aria-labelledby="universes-title">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">六大宇宙</p>
      <h2 id="universes-title" className="mt-1 font-display text-3xl font-semibold leading-tight sm:text-4xl">
        从这里走进任何一个宇宙
      </h2>
      <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink/80">
        主线负责带你看清尺度；六个宇宙各自展开：结构图谱、细胞器剧场、生命过程、虚拟实验、考试实战和教室工具。
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {chapters.map((chapter) => (
          <Link key={chapter.id} to={chapter.to} className="riso-card group block p-5">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">
              {chapter.universe}
            </span>
            <h3 className="mt-1 flex items-center gap-2 font-display text-xl font-semibold">
              {chapter.label}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink/80">{chapter.desc}</p>
          </Link>
        ))}
      </div>

      <div className="riso-card mt-8 flex flex-wrap items-center gap-4 p-5">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">随堂快测</p>
          <h3 className="mt-1 font-display text-xl font-semibold">5 道题，看看这一趟记住了多少</h3>
          <p className="mt-1 text-sm leading-relaxed text-ink/80">
            题库覆盖光合作用、呼吸作用与综合三大考点，答错的题会自动进入错题本。
          </p>
        </div>
        <Link
          to="/exam?mode=quick"
          className="riso-pill ink-press inline-flex min-h-[44px] items-center gap-2 bg-coral px-4 py-2 text-sm font-semibold on-accent sm:min-h-0"
        >
          开始 5 题快测
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <main>
      <JourneySection />
      <Universes />
    </main>
  );
}
