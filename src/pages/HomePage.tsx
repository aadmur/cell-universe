import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowUp, Compass, Info, SkipForward, Mouse, Play, Orbit, X, Move3D } from 'lucide-react';
import '../components/journey/journey.css';
import { JourneyHud } from '../components/journey/JourneyHud';
import { journey, maizeParts, stopDepth, type JourneyStop, type MaizePart } from '../content/journey';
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
/** 滚动分镜：第 0 屏是标本（细胞），第 1–7 屏依次是七站。 */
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
  const [params] = useSearchParams();
  const routeKey = useLocation().key;
  const linkedIndex = journey.stops.findIndex(s => s.id === params.get('stop'));
  // The child WebGL stage draws synchronously, before effects can scroll the page
  // or turn off a saved free-exploration session.
  const firstStop = useRef(linkedIndex);
  const initial = journey.stops[linkedIndex >= 0 ? linkedIndex : 3];
  const trackRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<JourneyHandle | null>(null);
  const scrollF = useRef(linkedIndex+1);
  const filmDepth = useRef<number | null>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const filmStarted = useRef(false);
  const [hud, setHud] = useState<Hud>(()=>({depth:stopDepth(initial),viewNm:initial.viewNm,barNm:initial.viewNm/5,barPx:110}));
  const hudRef = useRef(hud);
  hudRef.current = hud;
  const [details,setDetails]=useState<false|'all'|MaizePart>(false);
  const [hero,setHero]=useState(linkedIndex<0);
  const motion=useAppStore(s=>s.motion);
  const [film, setFilm] = useState(false);
  const [ready, setReady] = useState(false);
  const [labelsOn, setLabelsOn] = useState(() => window.innerWidth > 640);
  const free = useAppStore((s) => s.freeExplore);
  const depth = useAppStore((s) => s.journeyDepth);
  const theme = useAppStore((s) => s.theme);
  const navigate = useNavigate();

  // 滚动即推进：ScrollTrigger 把滚动位置映射成缩放深度。
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const update=()=>{
      scrollF.current=clamp(window.scrollY/window.innerHeight,0,SECTION_COUNT-1);
      setHero(scrollF.current<.45);
    };
    update();
    const trigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate:update, onRefresh:update,
    });
    window.addEventListener('scroll',update,{passive:true});
    return () => {trigger.kill();window.removeEventListener('scroll',update)};
  }, []);

  const getDepth = useCallback(() => {
    if(firstStop.current>=0)return STOP_DEPTHS[firstStop.current];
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
    tl.to(proxy,{d:STOP_DEPTHS[1],duration:1.2,ease:'power2.inOut',delay:1.8})
      .to(proxy,{d:STOP_DEPTHS[2],duration:1.75,ease:'sine.inOut'})
      .to(proxy,{d:CELL_DEPTH,duration:1.9,ease:'sine.inOut'});
    timeline.current=tl;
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
    if (useAppStore.getState().freeExplore || window.scrollY>2 || window.location.search) return;
    startFilm();
  }, [ready, startFilm]);

  useEffect(()=>{if(!motion)skipFilm()},[motion,skipFilm]);
  // 入场镜头期间，任何用户输入都立即接管。
  useEffect(() => {
    if (!film) return;
    const takeOver = () => skipFilm();
    window.addEventListener('wheel', takeOver, { passive: true });
    window.addEventListener('pointerdown', takeOver, { passive: true });
    window.addEventListener('keydown', takeOver);
    return () => {
      window.removeEventListener('wheel', takeOver);
      window.removeEventListener('pointerdown', takeOver);
      window.removeEventListener('keydown', takeOver);
    };
  }, [film, skipFilm]);

  const scrollToStop = useCallback((index: number, smooth = true) => {
    window.scrollTo({
      top: (index + 1) * window.innerHeight,
      behavior: smooth && !isReducedMotion() ? 'smooth' : 'instant',
    });
  }, []);

  // 学习路径可以直接跳到某一站。
  useEffect(() => {
    if (linkedIndex >= 0) {
      skipFilm();
      useAppStore.getState().setFreeExplore(false);
      scrollF.current=linkedIndex+1;
      setHero(false);
      scrollToStop(linkedIndex,false);
    }
    firstStop.current=-1;
  }, [linkedIndex, routeKey,scrollToStop,skipFilm]);

  // Keep the share link in step with the scroll track, never the eased camera.
  // Preserve the router's history entry and unrelated filters or anchors.
  useEffect(()=>{
    if(free || film)return;
    let timer:number;
    const sync=()=>{
      const f=scrollF.current;
      const stop=f<.45?null:journey.stops[nearestStop(depthAt(f))].id;
      const url=new URL(window.location.href);
      if(url.searchParams.get('stop')===stop)return;
      if(stop)url.searchParams.set('stop',stop);
      else url.searchParams.delete('stop');
      window.history.replaceState(window.history.state,'',url);
    };
    const schedule=()=>{
      clearTimeout(timer);
      timer=window.setTimeout(sync,200);
    };
    schedule();
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    return ()=>{
      clearTimeout(timer);
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
    };
  },[free,film,motion]);

  const jump = useCallback(
    (index: number) => {
      skipFilm();
      play('zoom');
      if (useAppStore.getState().freeExplore) useAppStore.getState().setJourneyDepth(STOP_DEPTHS[index]);
      else scrollToStop(index,false);
    },
    [scrollToStop,skipFilm],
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
    skipFilm();
    const s = useAppStore.getState();
    if (!s.freeExplore) {
      s.setJourneyDepth(hudRef.current.depth);
      s.setFreeExplore(true);
    }
    s.setJourneyDepth(clamp(useAppStore.getState().journeyDepth - Math.log10(factor), DEPTH_MIN, DEPTH_MAX));
    play('zoom');
  }, [skipFilm]);

  const toggleFree = useCallback(() => {
    skipFilm();
    const s = useAppStore.getState();
    if (s.freeExplore) {
      if(!hero || nearestStop(hudRef.current.depth)!==3) scrollToStop(nearestStop(hudRef.current.depth),false);
      s.setFreeExplore(false);
    } else {
      s.setJourneyDepth(hudRef.current.depth);
      s.setFreeExplore(true);
    }
    play('tick');
  }, [hero,scrollToStop,skipFilm]);

  const poster = useCallback(async () => {
    const handle = sceneRef.current;
    if (!handle) {window.alert('当前显示静态剖面图，三维海报需要 WebGL 支持。');return}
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

  const currentHero = hero && (!free || stopIndex===3);
  const reset = useCallback(()=>{
    const store=useAppStore.getState();
    if(store.freeExplore) store.setJourneyDepth(STOP_DEPTHS[nearestStop(hudRef.current.depth)]);
  },[]);
  return (
    <section ref={trackRef} aria-label={journey.title} className="journey" style={{height:`calc(${SECTION_COUNT*100}dvh - var(--head))`}}>
      <div className="journey-window">
        <div className="journey-layout">
          <div className="introduction" data-home={currentHero}>
            {currentHero ? <>
              <div className="folio"><span/> BIO-102 <i/> 植物细胞图鉴</div>
              <h1 aria-label={site.title}>
                {journey.hero.heading[0]}<span className="edition">{journey.hero.edition}<Orbit size={22}/></span>
                <br/><strong>{journey.hero.heading[1]}
                  <svg viewBox="0 0 420 28" preserveAspectRatio="none"><path d="M4 22 Q110 -2 414 10 Q279 6 6 26 M35 24Q269 5 403 18" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round"/></svg>
                </strong>
              </h1>
              <p className="lead">{journey.hero.guide}</p>
            </> : <div className="station-story" data-stop={stop.id} aria-live="polite">
              <h1 className="sr-only">{site.title}</h1>
              <div className="folio"><span/> 第 0{stopIndex+1} 站 <i/> {stop.scale}</div>
              <h2>{stop.title}</h2>
              <p>{stop.caption}</p>
              <div className="exam-point"><b>考点</b> {stop.exam[0]}</div>
            </div>}
            <div className="intro-actions">
              {currentHero ? <button className="riso-pill primary" onClick={()=>{skipFilm();useAppStore.getState().setFreeExplore(false);scrollToStop(0,false)}}>
                <Play fill="currentColor" size={18}/>{journey.hero.start}<ArrowRight size={20}/>
              </button>:<Link className="riso-pill primary" to={stop.to.href}>{stop.to.label}<ArrowRight size={17}/></Link>}
              <button className="riso-pill" onClick={toggleFree} aria-pressed={free} data-active={free}><Compass size={21}/>{free?site.ui.scrollDrive:site.ui.freeExplore}</button>
            </div>
            <div className="journey-hints">
              {!currentHero && !free && stop.id==='maize' && <span className="maize-scroll"><ArrowUp size={14}/>{journey.hero.swipe}</span>}
              <span><Mouse size={16}/>{free?'拖动标尺': '滚动推进'}</span><span><Move3D size={17}/>拖拽旋转</span>
              <button type="button" onClick={()=>setDetails('all')}><Info size={15}/>{currentHero?journey.hero.annotation:'全部考点'}</button>
            </div>
          </div>
          <div className="lens">
            <JourneyScene sceneRef={sceneRef} getDepth={getDepth} labelsOn={labelsOn}
              onHud={setHud} onZoom={zoom} onReset={reset} onSelectPart={setDetails}
              onSelectStructure={(id)=>navigate('/atlas?focus='+id)} onReady={()=>setReady(true)} />
            <div className="reticle" aria-hidden="true"><i/><i/><i/><i/></div>
            <div className="lens-stars" aria-hidden="true">{[1,2,3].map(i=><svg key={i} width="34" height="38" viewBox="0 0 34 38">
              <path d="M17 2Q19 17 32 19Q19 21 17 36Q15 21 2 19Q15 17 17 2Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/></svg>)}</div>
            {film && <button className="skip-film" onClick={skipFilm}><SkipForward size={15}/>{site.ui.skipIntro}</button>}
          </div>
          <JourneyHud hud={hud} stop={stop} stopIndex={stopIndex} free={free} depth={depth} labelsOn={labelsOn}
            canReplay={!isReducedMotion()} onZoom={zoom}
            onDepth={d=>useAppStore.getState().setJourneyDepth(d)}
            onJump={jump} onToggleLabels={()=>setLabelsOn(v=>!v)}
            onReset={()=>trackRef.current?.querySelector('canvas')?.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))}
            onPoster={()=>void poster().catch(()=>window.alert('请检查下载权限后重试。'))}
            onReplay={()=>{useAppStore.getState().setFreeExplore(false);window.scrollTo({top:0,behavior:'instant'});startFilm()}}
          />
        </div>
      </div>
      {details && <Reading stop={stop} part={details==='all'?undefined:details} onClose={()=>setDetails(false)}/>}
    </section>
  );
}

function Reading({stop,part,onClose}:{stop:JourneyStop;part?:MaizePart;onClose:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal()},[]);
  if(part){
    const {name,detail}=maizeParts[part];
    return <dialog ref={ref} className="riso-card reading" onClose={onClose} aria-label={name}>
      <button onClick={()=>ref.current?.close()} aria-label="关闭"><X/></button>
      <div className="folio">一株玉米 · 结构观察</div>
      <h2>{name}</h2>
      <p>{detail}</p>
    </dialog>;
  }
  return <dialog ref={ref} className="riso-card reading" onClose={onClose} aria-label={site.ui.textEquivalent}>
    <button onClick={()=>ref.current?.close()} aria-label="关闭"><X/></button>
    <div className="folio">文字版说明 · {stop.title}</div>
    <h2>{stop.title} · {stop.sizeDisplay}</h2>
    <p>{stop.caption}</p>
    <ul>{stop.exam.map(e=><li key={e}>{e}</li>)}</ul>
    <p>{journey.hero.lead}</p>
    <p>{journey.note} {site.ui.keyboardHint}</p>
    {journey.stops.map(s=><details key={s.id}><summary>{s.title} · {s.sizeDisplay}</summary><p>{s.caption}</p>
      <Link to={s.to.href}>{s.to.label} →</Link></details>)}
  </dialog>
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
