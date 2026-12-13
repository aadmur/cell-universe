import { useCallback, useEffect, useRef, useState } from 'react';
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

/** 所有过程共用的确定性时钟：播放、步骤选择、速度与 1/24 秒逐帧步进。 */
export function useProcessPlayback(stepCount: number, processId: string) {
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const reduced = useReducedMotion();
  const frame = useRef(0);

  const select = useCallback((index: number) => {
    setStep(Math.max(0, Math.min(stepCount - 1, index)));
    setProgress(0);
    setPhase(0);
    setPlaying(false);
  }, [stepCount]);

  const move = useCallback((direction: number) => {
    setStep(current => {
      setProgress(0);
      setPhase(0);
      setPlaying(false);
      return Math.max(0, Math.min(stepCount - 1, current + direction));
    });
  }, [stepCount]);

  const seekFrame = useCallback((direction: number) => {
    setPlaying(false);
    setStep(current => {
      let nextStep = current;
      let nextProgress = progress + direction * FRAME_SECONDS / STEP_SECONDS;
      if (nextProgress > 1 && current < stepCount - 1) {
        nextStep += 1;
        nextProgress = 0;
      } else if (nextProgress < 0 && current > 0) {
        nextStep -= 1;
        nextProgress = 1;
      }
      setProgress(Math.max(0, Math.min(1, nextProgress)));
      setPhase(value => Math.max(0, value + direction * FRAME_SECONDS / 5));
      return nextStep;
    });
  }, [progress, stepCount]);

  const toggle = useCallback(() => {
    if (reduced) return;
    setPlaying(value => !value);
    if (step === stepCount - 1 && progress >= 1) {
      setProgress(0);
      setPhase(0);
    }
  }, [progress, reduced, step, stepCount]);

  useEffect(() => {
    select(0);
    setSpeed(1);
  }, [processId, select]);

  useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);

  useEffect(() => {
    if (!playing || reduced) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      setPhase(value => value + dt * speed / 5);
      setProgress(value => {
        const next = value + dt * speed / STEP_SECONDS;
        if (next < 1) return next;
        if (step < stepCount - 1) {
          setStep(step + 1);
          return 0;
        }
        setPlaying(false);
        return 1;
      });
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [playing, reduced, speed, step, stepCount]);

  const scrub = useCallback((value: number) => {
    setPlaying(false);
    setProgress(Math.max(0, Math.min(1, value)));
    setPhase(value * STEP_SECONDS / 5);
  }, []);

  return {
    step,
    progress,
    phase,
    playing,
    speed,
    setSpeed,
    select,
    move,
    seekFrame,
    toggle,
    scrub,
    reduced,
  };
}