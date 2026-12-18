import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Film, Play, RotateCcw } from 'lucide-react';
import { prologue as copy } from '../../content/prologue';
import { resolvedQuality, useAppStore } from '../../store/useAppStore';
import './prologue.css';

type Source = '4K' | 'HD';

export function Prologue({ reduced }: { reduced: boolean }) {
  const eco = useAppStore(s => resolvedQuality(s) === 'eco');
  const [quality, setQuality] = useState<Source>(() =>
    eco || window.matchMedia('(max-width: 760px)').matches ? 'HD' : '4K');
  const [shot, setShot] = useState<number | null>(null);
  const [seen, setSeen] = useState(false);
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  const resumeAt = useRef<number | null>(null);
  // A newly mounted video reports paused until autoplay actually starts.
  // Carry playback intent across source changes, including slow first loads.
  const paused = useRef(false);
  const follow = useRef(false);
  const region = useRef<HTMLElement>(null);
  const open = shot !== null;
  const active = copy.shots[shot ?? 0];

  useEffect(() => {
    if (!open) return;
    region.current?.scrollIntoView({block:'start', behavior:'instant'});
    const background = () => { if (document.hidden) player.current?.pause() };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) player.current?.pause();
    });
    if (region.current) observer.observe(region.current);
    document.addEventListener('visibilitychange',background);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange',background);
    };
  }, [open]);
  useEffect(() => { if (reduced) player.current?.pause() }, [reduced]);

  function start(index: number) {
    resumeAt.current = null;
    paused.current = false;
    follow.current = !open || document.activeElement === player.current;
    setFailed(!navigator.onLine);
    setShot(index);
    if (index === shot && player.current) {
      player.current.currentTime = 0;
      void player.current.play().catch(() => {});
    }
  }
  function switchQuality(next: Source) {
    const video = player.current;
    if (video && next !== quality) {
      resumeAt.current ??= video.currentTime;
    }
    setFailed(!navigator.onLine);
    setQuality(next);
  }
  function ready(video: HTMLVideoElement) {
    if (follow.current) video.focus({preventScroll:true});
    follow.current = false;
    if (resumeAt.current !== null) {
      if (resumeAt.current > 0) video.currentTime = resumeAt.current;
      resumeAt.current = null;
    }
    if (document.hidden || paused.current) video.pause();
  }
  function skip() {
    player.current?.pause();
    setSeen(true);
    setShot(null);
    requestAnimationFrame(() => {
      const stage = document.getElementById('theater-stage');
      stage?.scrollIntoView({block:'start',behavior:'instant'});
      stage?.querySelector('button')?.focus({preventScroll:true});
    });
  }
  function next() {
    if (shot === null || shot === copy.shots.length - 1) skip();
    else if (!reduced) start(shot+1);
  }
  function fallback() {
    if (quality === '4K') setQuality('HD');
    else setFailed(true);
  }

  return <section ref={region} className="reel riso-card" aria-label={copy.label} data-open={open}
    onKeyDown={e => { if(open && e.key==='Escape'){e.stopPropagation(); skip()} }}>
    <div className="reel__intro">
      <p><Film size={15}/>{copy.label} <span>05 幕 / 30 秒</span></p>
      <h2>{copy.name}</h2>
      <div className="reel__actions">
        {!open && <button type="button" className="reel__start" onClick={()=>start(0)}>
          {seen ? <RotateCcw size={15}/> : <Play size={15} fill="currentColor"/>}
          {seen ? copy.replay : copy.play}
        </button>}
        {open && <div className="reel__quality" role="group" aria-label="视频清晰度">
          {(['HD','4K'] as const).map(q => <button key={q} type="button"
            aria-pressed={quality===q} onClick={()=>switchQuality(q)}>{q}</button>)}
        </div>}
        <button type="button" className="reel__skip" onClick={skip}>
          {copy.skip}<ArrowDown size={14}/>
        </button>
      </div>
    </div>
    {open && <div className="reel__screen">
      {failed ? <img src={'/prologue/'+(shot+1)+'-thumb.webp'} alt={active.title}/> :
        <video ref={player} key={shot+quality}
          src={'/prologue/'+(shot+1)+(quality==='HD'?'-small':'')+'.mp4'}
          poster={'/prologue/'+(shot+1)+'.webp'} controls muted playsInline autoPlay={!paused.current}
          onPlay={()=>{paused.current=false}}
          onPause={e=>{if(!e.currentTarget.ended) paused.current=true}}
          onLoadedMetadata={e=>ready(e.currentTarget)}
          aria-label={active.title} aria-describedby="shot-text" onEnded={next} onError={fallback}/>}
    </div>}
    {open && <div className="reel__detail" aria-live="polite">
      <h3><span>0{shot+1} / 05</span>{active.title}</h3>
      <p id="shot-text">{active.detail}</p>
      <p className="reel__note">{copy.note}</p>
      {failed && <p role="status">{copy.fallback}</p>}
    </div>}
    <div className="reel__chapters" role="group" aria-label="选择序章镜头">
      {copy.shots.map((item,i)=><button key={item.title}
        type="button" aria-label={'播放第'+(i+1)+'幕 '+item.title}
        aria-pressed={shot===i} onClick={()=>start(i)}>
        <img src={'/prologue/'+(i+1)+'-thumb.webp'} alt="" width="480" height="270"/>
        <span>0{i+1}</span><strong>{item.title}</strong>
      </button>)}
    </div>
  </section>;
}
