import {useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {Mouse, Hand} from 'lucide-react';
import './story.css';

/** Use the same timeline for manual seeking and page scrolling. No wheel listeners. */
export function ScrollStory({children,steps,disabled,progress,onSeek}:{
  children:ReactNode;
  steps:number;
  disabled:boolean;
  progress:number;
  onSeek:(p:number)=>void;
}){
  const [guided,setGuided]=useState(false);
  const track=useRef<HTMLDivElement>(null);
  const spacer=useRef<HTMLDivElement>(null);
  const seek=useRef(onSeek);
  const startAt=useRef(0);
  const active=guided&&!disabled;
  seek.current=onSeek;

  useLayoutEffect(()=>{
    if(disabled)setGuided(false);
    if(!active||!track.current||!spacer.current)return;
    gsap.registerPlugin(ScrollTrigger);
    const element=track.current;
    const offset=()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--head'))+8;
    let started=false;
    const scroll=ScrollTrigger.create({
      trigger:element,
      start:()=>'top top+='+offset(),
      end:()=>'+='+(spacer.current?.offsetHeight??1),
      onUpdate:trigger=>{if(started)seek.current(trigger.progress)}
    });
    scroll.refresh();
    const pos=scroll.start+(scroll.end-scroll.start)*startAt.current;
    window.scrollTo({top:pos,behavior:'instant'});
    scroll.update();
    started=true;
    seek.current(startAt.current);
    function exit(event:KeyboardEvent){
      if(event.key==='Escape')setGuided(false);
    }
    window.addEventListener('keydown',exit);
    return ()=>{
      started=false;
      window.removeEventListener('keydown',exit);
      const y=window.scrollY;
      const {start,end}=scroll;
      scroll.kill();
      if(y>start)window.scrollTo({top:start+Math.max(0,y-end),behavior:'instant'});
    };
  },[active,disabled,steps]);

  return <div ref={track} className="story-track" data-guided={active}>
    <div className="story-pin">
      {!disabled&&<div className="story-bar">
        <button type="button" className="riso-pill" aria-pressed={active}
          onClick={()=>{startAt.current=progress>=1?0:progress;setGuided(v=>!v)}}>
          {active?<Hand size={16}/>:<Mouse size={16}/>}
          {active?'退出滚动分镜':'滚动分镜'}
        </button>
        {active&&<><progress value={progress} max="1" aria-label="分镜进度"/><span>滚动推进 · Esc 退出</span></>}
      </div>}
      {children}
    </div>
    {active&&<div ref={spacer} aria-hidden style={{height:Math.min(5,steps)*76+'svh'}}/>}
  </div>;
}
