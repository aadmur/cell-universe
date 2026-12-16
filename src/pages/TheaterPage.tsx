import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  Box,
  Info,
  Layers3,
  Pause,
  Play,
  ScanLine,
} from 'lucide-react';
import { Breadcrumbs } from '../components/layout/Chrome';
import { EndosymbiosisPlayer } from '../components/theater/EndosymbiosisPlayer';
import { TheaterStage } from '../components/theater/TheaterStage';
import { Prologue } from '../components/theater/Prologue';
import {ScrollStory} from '../components/ScrollStory';
import { useReducedMotion } from '../components/processes/useProcessPlayback';
import '../components/theater/theater.css';
import { theaterById, theaters } from '../content/theaters';
import { setSoundscape } from '../lib/sound';
import { useAppStore } from '../store/useAppStore';

type TheaterView = 'organelle' | 'membrane';
const STEP_DURATION = 8;

export default function TheaterPage() {
  const { id = 'chloroplast' } = useParams();
  const meta = theaterById(id);
  const [params, setParams] = useSearchParams();
  const view: TheaterView = params.get('view') === 'membrane' ? 'membrane' : 'organelle';
  const [activeStep, setActiveStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [labelsOn, setLabelsOn] = useState(true);
  const [focus,setFocus]=useState('');
  const [stepProgress, setStepProgress] = useState(0);
  const reduced = useReducedMotion();
  const sound = useAppStore(state => state.sound);
  const frame = useRef(0);
  const playOnEntry=useRef(false);
  const current = activeStep > 0 ? meta.membraneSteps[activeStep - 1] : undefined;

  useEffect(() => {
    setFocus('');
    setActiveStep(0);
    setStepProgress(0);
    setPlaying(playOnEntry.current && view==='membrane');
    playOnEntry.current=false;
  }, [meta.id, view]);

  useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);

  useEffect(() => {
    if (sound) setSoundscape(meta.id === 'chloroplast' ? 'light' : 'pulse');
    return () => {
      if (sound) setSoundscape(null);
    };
  }, [meta.id, sound]);

  useEffect(() => {
    if (!playing || reduced || view !== 'membrane') return;
    if (activeStep === 0) {
      setActiveStep(1);
      return;
    }
    let last = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(0.1, (now - last) / 1000);
      last = now;
      setStepProgress(value => {
        const next = value + delta / STEP_DURATION;
        if (next < 1) return next;
        if (activeStep < meta.membraneSteps.length) {
          setActiveStep(activeStep + 1);
          return 0;
        }
        setPlaying(false);
        return 1;
      });
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [activeStep, meta.membraneSteps.length, playing, reduced, view]);

  const changeView = useCallback((next: TheaterView) => {
    const updated = new URLSearchParams(params);
    if (next === 'membrane') updated.set('view', 'membrane');
    else updated.delete('view');
    setParams(updated);
  }, [params, setParams]);

  const selectStep = useCallback((step: number) => {
    setActiveStep(step);
    setStepProgress(0);
    setPlaying(false);
    if (view !== 'membrane') changeView('membrane');
  }, [changeView, view]);

  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if((e.target as HTMLElement)?.closest('input,button,select,canvas,textarea,a')||!useAppStore.getState().teacher)return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();
        if(view==='organelle')changeView('membrane');
        else selectStep(Math.min(meta.membraneSteps.length,Math.max(0,activeStep+(e.key==='ArrowRight'?1:-1))));
      }
      if(e.code==='Space'&&!reduced){e.preventDefault();setPlaying(v=>!v)}
    };
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[activeStep,meta,view,changeView,selectStep,reduced]);

  const togglePlayback = () => {
    if (reduced) return;
    if(view==='organelle'){
      playOnEntry.current=true;
      changeView('membrane');
      return;
    }
    if (view === 'membrane' && activeStep === 0) setActiveStep(1);
    if (view === 'membrane' && activeStep === meta.membraneSteps.length && stepProgress >= 1) {
      setActiveStep(1);
      setStepProgress(0);
    }
    setPlaying(value => !value);
  };

  return <main className="theater-page mx-auto max-w-[1280px] px-3 py-5 sm:px-4 sm:py-8 lg:px-6">
    <Breadcrumbs items={[{ label: '双细胞器剧场', to: '/theater/chloroplast' }, { label: meta.short }]} />
    <nav className="theater-tabs" aria-label="选择细胞器">
      {theaters.map(theater => <Link key={theater.id}
        to={`/theater/${theater.id}${view === 'membrane' ? '?view=membrane' : ''}`}
        className="riso-pill" data-active={theater.id === meta.id}
        aria-current={theater.id === meta.id ? 'page' : undefined}>
        {theater.id === 'chloroplast' ? <Layers3 size={16} /> : <Box size={16} />}{theater.short}
      </Link>)}
    </nav>
    <header className="theater-heading">
      <div>
        <p className="font-mono text-[11px] tracking-[0.08em] text-ink/70">{meta.kicker}</p>
        <h1>{meta.title}</h1>
        <p>{meta.lede}</p>
      </div>
      <Link className="theater-other" to={meta.other.to}>{meta.other.label}<ArrowRight size={14} /></Link>
    </header>

    {view === 'organelle' && <Prologue key={meta.id} reduced={reduced}/>}
    <ScrollStory key={meta.id} disabled={view!=='membrane'||reduced} steps={meta.membraneSteps.length}
      progress={(Math.max(0,activeStep-1)+stepProgress)/meta.membraneSteps.length}
      onSeek={p=>{
        const value=p*meta.membraneSteps.length;
        const index=Math.min(meta.membraneSteps.length-1,Math.floor(value));
        setPlaying(false);
        setActiveStep(index+1);
        setStepProgress(value-index);
      }}>
    <div className="theater-layout">
      <section id="theater-stage" className="theater-main riso-card" aria-label={`${meta.short}实时三维舞台`}>
        <div className="theater-toolbar">
          <button className="riso-pill" type="button" data-active={view === 'organelle'}
            aria-pressed={view === 'organelle'} onClick={() => changeView('organelle')}>
            <ScanLine size={15} />{meta.organelleView}
          </button>
          <button className="riso-pill" type="button" data-active={view === 'membrane'}
            aria-pressed={view === 'membrane'} onClick={() => changeView('membrane')}>
            <Layers3 size={15} />{meta.membraneView}
          </button>
          <span className="theater-toolbar__spacer" />
          <button className="riso-pill" type="button" data-active={labelsOn}
            aria-pressed={labelsOn} onClick={() => setLabelsOn(value => !value)}>结构标签</button>
          <button className="riso-pill theater-play" type="button" onClick={togglePlayback}
            disabled={reduced} aria-label={playing ? '暂停膜内动画' : '播放膜内动画'}>
            {playing ? <Pause size={15} /> : <Play size={15} />}{playing ? '暂停' : '播放'}
          </button>
        </div>
        <TheaterStage meta={meta} view={view} activeStep={activeStep} focus={focus} onFocus={setFocus}
          time={view==='membrane'?(Math.max(0,activeStep-1)+stepProgress)*STEP_DURATION:undefined}
          playing={playing} labelsOn={labelsOn} onSelectStep={selectStep} />
        {view === 'membrane' && <div className="theater-steps" aria-label="膜内全部分镜">
          <button type="button" data-active={activeStep === 0} onClick={() => selectStep(0)}>
            <span>00</span>全流程
          </button>
          {meta.membraneSteps.map((step, index) => <button key={step.id} type="button"
            data-active={activeStep === index + 1} onClick={() => selectStep(index + 1)}>
            <span>{step.number} · {Math.round((activeStep === index + 1 ? stepProgress : 0) * 100)}%</span>{step.title}
          </button>)}
        </div>}
      </section>

      <aside className="theater-caption riso-card" aria-live="polite">
        <p className="font-mono text-[10px] text-ink/70">{view === 'membrane' ? '膜内分镜' : '细胞器剖切'}</p>
        <h2>{current?.title ?? (view === 'membrane' ? '膜内分子机器总览' : meta.organelleView)}</h2>
        <p className="theater-caption__where">{current?.where ?? meta.title}</p>
        <p className="theater-caption__summary">{current?.summary ??
          (view === 'membrane' ? '点击“播放”从第一步依次观看，也可选择任意分镜。电子、H⁺ 和 ATP 的位置与旋转均为实时三维动画。' : meta.simplify)}</p>
        {current && <p className="theater-caption__watch"><strong>观察：</strong>{current.watch}</p>}
        {current ? <section className="theater-exam">
          <h3><BookOpenCheck size={15} />分镜考点</h3>
          <ul>{current.exam.map(point => <li key={point}>{point}</li>)}</ul>
        </section> : view === 'organelle' && <ul className="theater-organelle-list">
          {meta.labels.map(label => <li key={label.id}><button type="button"
            onClick={()=>setFocus(focus===label.id?'':label.id)} aria-pressed={focus===label.id}
            aria-label={'聚焦'+label.text}>{label.text}</button></li>)}
        </ul>}
        <Link className="theater-process-link"
          to={meta.id === 'chloroplast' ? '/processes/photosynthesis' : '/processes/respiration'}>
          查看完整生命过程<ArrowRight size={14} />
        </Link>
      </aside>
    </div>
    </ScrollStory>
    <p className="theater-simplify riso-card"><Info size={13} aria-hidden="true" /> <strong>简化说明：</strong>{meta.simplify}
      {reduced && ' 减少动态效果已启用，动画与镜头漂移暂停；分镜和静态三维结构仍可操作。'}
    </p>
    <EndosymbiosisPlayer />
  </main>;
}
