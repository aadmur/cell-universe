import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Info,
  Pause,
  Play,
  StepBack,
  StepForward,
} from 'lucide-react';
import { Breadcrumbs } from '../components/layout/Chrome';
import { ProcessScene } from '../components/processes/ProcessScene';
import { ExamMap } from '../components/processes/ExamMap';
import {ScrollStory} from '../components/ScrollStory';
import { STEP_SECONDS, useProcessPlayback, useTransport } from '../components/processes/useProcessPlayback';
import '../components/processes/processes.css';
import { processById, processes } from '../content/processes';
import { proteinRouteEnds, type ProteinRoute } from '../content/processes';
import { setSoundscape, play as playSound } from '../lib/sound';
import { useAppStore } from '../store/useAppStore';

const SPEEDS = [0.5, 1, 1.5, 2];

export default function ProcessPage() {
  const { id = 'photosynthesis' } = useParams();
  const [searchParams] = useSearchParams();
  const entry = processById(id);
  const [route, setRoute] = useState<ProteinRoute>('secretory');
  const [concentration, setConcentration] = useState(0.1);
  const [oxygen, setOxygen] = useState(30);
  const [magnification, setMagnification] = useState(80);
  const [illumination, setIllumination] = useState(55);
  const sound = useAppStore(state => state.sound);
  const steps = entry.steps.map((step, index) =>
    entry.meta.id === 'protein' && index === 4 ? proteinRouteEnds[route] : step,
  );
  const player = useProcessPlayback(steps.length, entry.meta.id);
  const current = steps[Math.min(player.step, steps.length - 1)];
  const {
    step, progress, phase, playing, speed, reduced,
    setSpeed, select, move, seekFrame, toggle, scrub,
  } = player;

  useEffect(() => {
    const requested = searchParams.get('step');
    if (!requested) return;
    const index = steps.findIndex((item) => item.number === requested || item.id === requested);
    if (index >= 0) select(index);
  }, [searchParams, entry.meta.id]);

  useEffect(() => {
    setRoute('secretory');
    setConcentration(0.1);
    setOxygen(30);
    setMagnification(80);
    setIllumination(55);
  }, [entry.meta.id]);

  useEffect(() => {
    if (entry.meta.id === 'plasmolysis') {
      setConcentration(step === 1 ? 0.65 : 0.1);
    }
  }, [entry.meta.id, step]);

  useEffect(() => {
    if (sound) setSoundscape(entry.meta.soundscape);
    return () => {
      if (sound) setSoundscape(null);
    };
  }, [entry.meta.soundscape, sound]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, canvas, button, a, [contenteditable="true"], [role="slider"]')) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        if (event.shiftKey) seekFrame(direction);
        else move(direction);
        playSound('step');
      } else if (event.code === 'Space' && !event.repeat) {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, seekFrame, toggle]);

  const chooseStep = (index: number) => {
    select(index);
    playSound('step');
  };

  return <main className="process-page mx-auto max-w-[1280px] px-3 py-5 sm:px-4 sm:py-8 lg:px-6">
    <Breadcrumbs items={[{ label: '生命过程', to: '/processes' }, { label: entry.meta.short }]} />
    <nav className="process-nav" aria-label="八条生命过程横向导航">
      {processes.map((process, index) => <Link key={process.meta.id}
        to={`/processes/${process.meta.id}`} className="riso-pill"
        data-active={process.meta.id === entry.meta.id}
        aria-current={process.meta.id === entry.meta.id ? 'page' : undefined}>
        <span>{String(index + 1).padStart(2, '0')}</span>{process.meta.short}
      </Link>)}
    </nav>

    <header className="process-hero">
      <p className="font-mono text-[11px] tracking-[0.08em] text-ink/70">{entry.meta.kicker}</p>
      <h1>{entry.meta.title}</h1>
      <p>{entry.meta.lede}</p>
    </header>

    <ScrollStory key={entry.meta.id} disabled={reduced} steps={steps.length}
      progress={(step+progress)/steps.length}
      onSeek={p=>useTransport.setState({seconds:p*steps.length*STEP_SECONDS,playing:false})}>
    <div className="process-layout" id="stage">
      <div>
        <ProcessScene key={entry.meta.id} onStep={select} id={entry.meta.id} title={entry.meta.title}
          step={step + 1} progress={progress} phase={phase}
          concentration={concentration} oxygen={oxygen}
          magnification={magnification} illumination={illumination} route={route}
          onConcentration={setConcentration} onOxygen={setOxygen}
          onMagnification={setMagnification} onIllumination={setIllumination}
          onRoute={setRoute} />
        <div className="process-transport riso-card" aria-label="过程播放控制">
          <div className="process-transport__row">
            <button className="riso-pill" type="button" disabled={step === 0}
              onClick={() => move(-1)} aria-label="上一步"><ChevronLeft size={16} />上一步</button>
            <button className="riso-pill" type="button" onClick={() => seekFrame(-1)}
              aria-label="后退一帧" title="后退 1/24 秒"><StepBack size={16} />逐帧</button>
            <button className="riso-pill process-play" type="button" onClick={toggle}
              disabled={reduced} title={reduced ? '减少动态效果模式下请逐帧查看' : undefined}
              aria-label={playing ? '暂停' : '播放'}>
              {playing ? <Pause size={17} /> : <Play size={17} />}{playing ? '暂停' : '播放'}
            </button>
            <button className="riso-pill" type="button" onClick={() => seekFrame(1)}
              aria-label="前进一帧" title="前进 1/24 秒">逐帧<StepForward size={16} /></button>
            <button className="riso-pill" type="button" disabled={step === steps.length - 1}
              onClick={() => move(1)} aria-label="下一步">下一步<ChevronRight size={16} /></button>
            <div className="process-speed" role="group" aria-label="播放速度">
              <span>速度</span>
              {SPEEDS.map(value => <button key={value} type="button" className="riso-pill"
                data-active={speed === value} aria-pressed={speed === value}
                onClick={() => setSpeed(value)}>{value}×</button>)}
            </div>
          </div>
          <label className="sr-only" htmlFor="process-progress">当前步骤播放进度</label>
          <input id="process-progress" className="process-scrub" type="range"
            min="0" max="1" step="0.001" value={progress}
            onChange={event => scrub(Number(event.target.value))} />
          <p className="process-keyboard">← / → 切换步骤 · Shift + ← / → 逐帧 · 空格播放 / 暂停 · 控件内保留原生键盘操作</p>
        </div>
        <div className="process-step-list" aria-label="全部步骤">
          {steps.map((item, index) => <button key={item.id} type="button"
            data-active={index === step} aria-pressed={index === step}
            onClick={() => chooseStep(index)}><span>{item.number}</span>{item.title}</button>)}
        </div>
      </div>

      <aside className="process-caption riso-card" aria-live="polite" aria-atomic="true">
        <span className="process-caption__number">{current.number}</span>
        <h2>{current.title}</h2>
        <p className="process-caption__where">{current.where}</p>
        <p className="process-caption__summary">{current.summary}</p>
        <p className="process-watch"><strong>观察重点：</strong>{current.watch}</p>
        <section className="process-exam">
          <h3><BookOpenCheck size={16} aria-hidden="true" />本步考点</h3>
          <ul>{current.exam.map(point => <li key={point}>{point}</li>)}</ul>
        </section>
        {entry.meta.theater && <Link className="process-theater-link" to={entry.meta.theater.to}>
          {entry.meta.theater.label}<ArrowRight size={15} />
        </Link>}
      </aside>
    </div>

    </ScrollStory>
    <div className="process-note riso-card">
      <strong><Info size={13} aria-hidden="true" /> 简化说明</strong>
      {entry.meta.simplify}
      {reduced && ' 当前已启用减少动态效果：动画保持暂停，仍可用步骤按钮与逐帧控制查看。'}
    </div>
    {(entry.meta.id==='photosynthesis'||entry.meta.id==='respiration') &&
      <ExamMap key={entry.meta.id} respiration={entry.meta.id==='respiration'}/>}
  </main>;
}
