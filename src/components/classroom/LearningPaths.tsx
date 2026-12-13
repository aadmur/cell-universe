import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Map, Route } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  classroomPage,
  learningPaths,
  pathById,
  type LearningPath,
} from '../../content/classroom';
import { isReducedMotion, useAppStore } from '../../store/useAppStore';
import { SectionHeading } from './SectionHeading';

const stopLabelClass =
  'flex min-h-[52px] min-w-0 flex-1 cursor-pointer items-start gap-3 rounded-lg ' +
  'p-1.5 hover:bg-butter/20';
const stopLinkClass =
  'grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 ' +
  'border-transparent hover:border-ink hover:bg-butter';
const checkboxClass =
  'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border-2 ' +
  'border-ink peer-focus-visible:ring-4 peer-focus-visible:ring-butter';
const continueLinkClass =
  'mt-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-full ' +
  'px-3 text-xs font-semibold underline decoration-coral decoration-2 ' +
  'underline-offset-4 hover:bg-butter/30';
const remoteButtonClass =
  'riso-pill ink-press grid h-11 w-11 shrink-0 place-items-center bg-card';

function isTyping(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  return Boolean(
    element &&
      (element.tagName === 'INPUT' ||
        element.tagName === 'TEXTAREA' ||
        element.tagName === 'SELECT' ||
        element.isContentEditable),
  );
}

/** 三条路径同时展开；store 保存当前路径与勾选记录，刷新后可以继续。 */
export function LearningPaths() {
  const pathId = useAppStore((state) => state.pathId);
  const pathDone = useAppStore((state) => state.pathDone);
  const teacher = useAppStore((state) => state.teacher);
  const setPath = useAppStore((state) => state.setPath);
  const togglePathStop = useAppStore((state) => state.togglePathStop);
  const [remoteIndex, setRemoteIndex] = useState(0);

  const activePath = pathById(pathId ?? learningPaths[0].id);
  const activeDone = activePath.stops.filter((stop) => pathDone.includes(stop.id));
  const remoteStop = activePath.stops[remoteIndex] ?? activePath.stops[0];

  useEffect(() => {
    if (!pathId) setPath(learningPaths[0].id);
  }, [pathId, setPath]);

  useEffect(() => {
    if (!teacher) return;
    const firstIncomplete = activePath.stops.findIndex((stop) => !pathDone.includes(stop.id));
    setRemoteIndex(firstIncomplete >= 0 ? firstIncomplete : 0);
    // 只在进入投影或切换路径时定位，不因手动勾选而突然翻站。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teacher, activePath]);

  const moveRemote = useCallback(
    (index: number) => {
      const next = Math.max(0, Math.min(activePath.stops.length - 1, index));
      setRemoteIndex(next);
      const stop = activePath.stops[next];
      window.requestAnimationFrame(() => {
        document.getElementById(`path-stop-${stop.id}`)?.scrollIntoView({
          block: 'center',
          behavior: isReducedMotion() ? 'auto' : 'smooth',
        });
      });
    },
    [activePath],
  );

  useEffect(() => {
    if (!teacher) return;
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (event.key === ' ' && target?.closest('button, a, [role="button"]')) return;
      if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        moveRemote(remoteIndex + 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        moveRemote(remoteIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [teacher, moveRemote, remoteIndex]);

  const selectPath = (path: LearningPath) => {
    if (path.id !== pathId) setPath(path.id);
  };

  const toggleStop = (path: LearningPath, stopId: string) => {
    if (path.id !== pathId) setPath(path.id);
    togglePathStop(stopId);
  };

  return (
    <section id="paths" aria-labelledby="paths-title" className="mt-12 scroll-mt-20">
      <SectionHeading
        index="01"
        eyebrow="教案与自学路线"
        titleId="paths-title"
        title={classroomPage.paths}
        description="三条路线完整展开。先选择一条，再逐站勾选；进度与已投入分钟数会保存在当前浏览器，站点名称右侧可直接跳转。"
        aside={
          <span className="chip chip--accent">
            <Route className="h-3.5 w-3.5" aria-hidden="true" />
            {learningPaths.length} 条路线 ·{' '}
            {learningPaths.reduce((sum, path) => sum + path.stops.length, 0)} 站
          </span>
        }
      />

      <div
        className={
          'mt-4 flex flex-col gap-2 rounded-xl border border-ink/20 bg-mint/10 ' +
          'px-4 py-3 text-xs leading-relaxed text-ink/75 sm:flex-row ' +
          'sm:items-center sm:justify-between'
        }
      >
        <span>
          当前路径：<strong className="text-ink">{activePath.title}</strong> · 已完成{' '}
          {activeDone.length}/{activePath.stops.length} 站
        </span>
        <span>切换路径会重置当前勾选；取消选择“清空学习数据”不会改动任何记录。</span>
      </div>

      <div className="mt-5 grid items-start gap-5 xl:grid-cols-3">
        {learningPaths.map((path, pathIndex) => {
          const selected = path.id === activePath.id;
          const completed = selected
            ? path.stops.filter((stop) => pathDone.includes(stop.id))
            : [];
          const percent = Math.round((completed.length / path.stops.length) * 100);
          const doneMinutes = completed.reduce((sum, stop) => sum + stop.minutes, 0);
          const continueStop =
            path.stops.find((stop) => !pathDone.includes(stop.id)) ?? path.stops[0];

          return (
            <article
              key={path.id}
              aria-labelledby={`path-title-${path.id}`}
              className={`riso-card relative overflow-hidden ${selected ? 'ring-4 ring-coral/25' : ''}`}
            >
              <div
                className={`h-2 ${
                  pathIndex === 0 ? 'bg-coral' : pathIndex === 1 ? 'bg-butter' : 'bg-mint'
                }`}
                aria-hidden="true"
              />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p
                      className={
                        'font-mono text-[11px] font-semibold uppercase ' +
                        'tracking-[0.12em] text-ink/60'
                      }
                    >
                      路线 {String(pathIndex + 1).padStart(2, '0')}
                    </p>
                    <h3 id={`path-title-${path.id}`} className="mt-1 font-display text-2xl font-bold">
                      {path.title}
                    </h3>
                  </div>
                  <span className={`chip shrink-0 ${selected ? 'chip--accent' : ''}`}>
                    {selected ? '进行中' : '可选择'}
                  </span>
                </div>
                <p className="mt-3 min-h-[3.75rem] text-sm leading-relaxed text-ink/75">
                  {path.lede}
                </p>

                <dl className="mt-4 grid grid-cols-2 gap-2 border-y border-dashed border-ink/25 py-3">
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/60">
                      规划用时
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-bold">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      {path.minutes > 0 ? `${path.minutes} 分钟` : '不限时'}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/60">
                      站点数量
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-bold">
                      <Map className="h-4 w-4" aria-hidden="true" />
                      {path.stops.length} 站
                    </dd>
                  </div>
                </dl>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink/70">
                      {classroomPage.progress}
                    </p>
                    <p className="font-display text-2xl font-bold">{selected ? percent : 0}%</p>
                  </div>
                  <div
                    className="mt-2 h-3 overflow-hidden rounded-full border-2 border-ink bg-card"
                    role="progressbar"
                    aria-label={`${path.title}完成进度`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={selected ? percent : 0}
                  >
                    <div
                      className="h-full rounded-full bg-leaf transition-[width] duration-300"
                      style={{ width: `${selected ? percent : 0}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-ink/70">
                    {selected
                      ? path.minutes > 0
                        ? `已勾选 ${completed.length} 站 · 累计 ${doneMinutes} / ${path.minutes} 分钟`
                        : `已勾选 ${completed.length} 站 · 自由探索不计时`
                      : '选择后开始记录此路线的进度'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => selectPath(path)}
                  aria-pressed={selected}
                  data-active={selected}
                  className="riso-pill ink-press mt-4 min-h-[44px] w-full bg-card px-4 py-2 text-sm font-bold"
                >
                  {selected ? '当前学习路径' : classroomPage.start}
                </button>
                {selected && (
                  <Link to={continueStop.to} className={continueLinkClass}>
                    {classroomPage.continue}：{continueStop.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>

              <ol className="border-t-2 border-ink bg-paper/45 p-3">
                {path.stops.map((stop, stopIndex) => {
                  const done = selected && pathDone.includes(stop.id);
                  const remoteCurrent = selected && teacher && remoteIndex === stopIndex;
                  return (
                    <li
                      key={stop.id}
                      id={`path-stop-${stop.id}`}
                      aria-current={remoteCurrent ? 'step' : undefined}
                      className={`scroll-mt-40 rounded-xl border-2 p-2 transition-colors ${
                        remoteCurrent ? 'border-ink bg-butter/35' : 'border-transparent'
                      } ${stopIndex > 0 ? 'mt-2' : ''}`}
                    >
                      <div className="flex items-start gap-1">
                        <label className={stopLabelClass}>
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() => toggleStop(path, stop.id)}
                            className="peer sr-only"
                            aria-label={`${done ? '取消完成' : '标记完成'}：${stop.label}`}
                          />
                          <span
                            className={`${checkboxClass} ${done ? 'bg-leaf text-white' : 'bg-card'}`}
                            aria-hidden="true"
                          >
                            {done ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <span className="font-mono text-[10px] text-ink">
                                {stopIndex + 1}
                              </span>
                            )}
                          </span>
                          <span className="min-w-0">
                            <span
                              className={`block text-sm font-bold leading-snug ${
                                done ? 'line-through decoration-leaf/60' : ''
                              }`}
                            >
                              {stop.label}
                            </span>
                            <span className="mt-1 block text-xs leading-relaxed text-ink/70">
                              {stop.note}
                            </span>
                            <span className="mt-1 block font-mono text-[10px] text-ink/55">
                              {stop.minutes > 0 ? `${stop.minutes} 分钟` : '自由安排'}
                              {done ? ` · ${classroomPage.done}` : ''}
                            </span>
                          </span>
                        </label>
                        <Link
                          to={stop.to}
                          aria-label={`直接前往：${stop.label}`}
                          className={stopLinkClass}
                        >
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </article>
          );
        })}
      </div>

      {teacher && (
        <div
          className={
            'riso-card no-print fixed bottom-4 left-1/2 z-30 flex ' +
            'w-[min(720px,calc(100%-2rem))] -translate-x-1/2 items-center ' +
            'gap-2 bg-card p-2'
          }
        >
          <button
            type="button"
            onClick={() => moveRemote(remoteIndex - 1)}
            disabled={remoteIndex === 0}
            aria-label="上一站"
            className={remoteButtonClass}
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="hidden min-w-0 flex-1 sm:block" aria-live="polite">
            <p className="font-mono text-[10px] text-ink/60">
              {activePath.title} · 第 {remoteIndex + 1}/{activePath.stops.length} 站
            </p>
            <p className="truncate text-sm font-bold">{remoteStop.label}</p>
          </div>
          <Link
            to={remoteStop.to}
            className={
              'riso-pill ink-press inline-flex min-h-[44px] flex-1 items-center ' +
              'justify-center gap-1.5 bg-butter px-3 py-2 text-xs font-bold ' +
              'on-accent sm:flex-none'
            }
          >
            打开此站
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => moveRemote(remoteIndex + 1)}
            disabled={remoteIndex === activePath.stops.length - 1}
            aria-label="下一站"
            className={remoteButtonClass}
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}