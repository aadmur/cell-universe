import { useCallback, useEffect, useRef, useState } from 'react';
import {create} from 'zustand';
import { useAppStore } from '../../store/useAppStore';

export const STEP_SECONDS = 8;
export const FRAME_SECONDS = 1 / 24;

/** 同时响应系统减少动态效果偏好与站内动画开关。 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    !useAppStore.getState().motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(!useAppStore.getState().motion || query.matches);
    query.addEventListener('change', update);
    const unsubscribe = useAppStore.subscribe(update);
    update();
    return () => {
      query.removeEventListener('change', update);
      unsubscribe();
    };
  }, []);
  return reduced;
}

/** A single, seekable time source for both SVG paths and molecular stages. */
export const useTransport=create<{id:string; seconds:number; speed:number; playing:boolean}>(()=>({
  id:'',seconds:0,speed:1,playing:false
}));

export function useProcessPlayback(stepCount:number,processId:string){
  const reduced=useReducedMotion();
  const {seconds,speed,playing}=useTransport();
  const duration=stepCount*STEP_SECONDS;
  const step=Math.min(stepCount-1,Math.floor(seconds/STEP_SECONDS));
  const progress=Math.min(1,seconds/STEP_SECONDS-step);
  const seek=useCallback((t:number)=>{
    useTransport.setState({seconds:Math.max(0,Math.min(t,duration)),playing:false});
  },[duration]);
  const select=useCallback((index:number)=>seek(Math.max(0,Math.min(index,stepCount-1))*STEP_SECONDS),[stepCount,seek]);
  const move=useCallback((direction:number)=>select(step+direction),[select,step]);
  const seekFrame=useCallback((direction:number)=>seek((Math.round(seconds/FRAME_SECONDS)+direction)*FRAME_SECONDS),[seconds,seek]);
  const scrub=useCallback((v:number)=>seek((step+Math.min(step===stepCount-1?1:.999999,v))*STEP_SECONDS),[step,seek,stepCount]);
  const toggle=useCallback(()=>{
    if(!reduced)useTransport.setState(s=>({playing:!s.playing,seconds:s.seconds>=duration?0:s.seconds}));
  },[reduced,duration]);
  const setSpeed=useCallback((value:number)=>useTransport.setState({speed:value}),[]);
  useEffect(()=>{
    useTransport.setState({id:processId,seconds:0,speed:1,playing:false});
    return ()=>useTransport.setState({playing:false});
  },[processId]);
  useEffect(()=>{if(reduced)useTransport.setState({playing:false})},[reduced]);
  const frame=useRef(0);
  useEffect(()=>{
    if(!playing || reduced)return;
    let last=performance.now();
    const tick=(now:number)=>{
      const dt=Math.min((now-last)/1000,.12);
      last=now;
      const state=useTransport.getState();
      if(!state.playing)return;
      const t=Math.min(duration,state.seconds+dt*state.speed);
      useTransport.setState({seconds:t,playing:t<duration});
      if(t<duration)frame.current=requestAnimationFrame(tick);
    };
    const view=document.querySelector('.process-layout');
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)useTransport.setState({playing:false});
    });
    if(view)observer.observe(view);
    frame.current=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(frame.current);observer.disconnect()};
  },[playing,reduced,duration]);
  return {step,progress,phase:seconds/5,playing,speed,setSpeed,select,move,seekFrame,toggle,scrub,reduced};
}
