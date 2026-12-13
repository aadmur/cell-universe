import { useCallback, useEffect, useState } from 'react';
import { Keyboard, Maximize2, Minimize2, Monitor, X } from 'lucide-react';
import { teacherMode } from '../../content/classroom';
import { useAppStore } from '../../store/useAppStore';

const consoleButton =
  'riso-pill ink-press inline-flex min-h-[44px] items-center gap-2 px-4 py-2 ' +
  'text-sm font-bold';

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

/** 本页的教师投影控制与键盘遥控。方向键翻站由学习路径面板接管。 */
export function TeacherConsole() {
  const teacher = useAppStore((state) => state.teacher);
  const setTeacher = useAppStore((state) => state.setTeacher);
  const [fullscreen, setFullscreen] = useState(false);
  const [feedback, setFeedback] = useState('');

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        setFeedback('当前浏览器不支持网页全屏，请使用浏览器的全屏命令。');
      }
    } catch {
      setFeedback('浏览器未允许全屏。请先用鼠标点按页面，再按 F 重试。');
    }
  }, []);

  const exitTeacher = useCallback(() => {
    setTeacher(false);
    setFeedback('');
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }, [setTeacher]);

  useEffect(() => {
    const syncFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    syncFullscreen();
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const currentTeacher = useAppStore.getState().teacher;
      if (event.key === 'Escape' && currentTeacher) {
        exitTeacher();
        return;
      }
      if (!currentTeacher || event.repeat || isTyping(event.target)) return;
      if (
        event.key.toLowerCase() === 'f' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        event.preventDefault();
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [exitTeacher, toggleFullscreen]);

  return (
    <section
      aria-labelledby="teacher-console-title"
      className={`riso-card relative overflow-hidden p-5 sm:p-6 ${teacher ? 'bg-mint/20' : ''}`}
    >
      <div className="absolute inset-y-0 left-0 w-2 bg-mint" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3 pl-2">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/65">
            讲台控制台
          </p>
          <h2 id="teacher-console-title" className="mt-1 font-display text-2xl font-bold">
            {teacherMode.title}
          </h2>
        </div>
        <span className={`chip shrink-0 ${teacher ? 'chip--accent' : ''}`} aria-live="polite">
          {teacher ? '投影中' : '待开启'}
        </span>
      </div>

      <p className={`mt-3 pl-2 leading-relaxed text-ink/80 ${teacher ? 'text-base' : 'text-sm'}`}>
        {teacherMode.lede}
      </p>

      <div className="mt-5 flex flex-wrap gap-2 pl-2">
        {teacher ? (
          <button
            type="button"
            onClick={exitTeacher}
            className={`${consoleButton} bg-coral on-accent`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            {teacherMode.off}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setTeacher(true)}
            className={`${consoleButton} bg-coral on-accent`}
          >
            <Monitor className="h-4 w-4" aria-hidden="true" />
            {teacherMode.on}
          </button>
        )}
        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          disabled={!teacher}
          className={`${consoleButton} bg-card font-semibold`}
        >
          {fullscreen ? (
            <Minimize2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          )}
          {fullscreen ? '退出全屏' : '切换全屏'}
          <kbd className="rounded border border-ink/30 px-1.5 font-mono text-[10px]">F</kbd>
        </button>
      </div>

      <div className="mt-5 border-t-2 border-dashed border-ink/25 pt-4 pl-2">
        <p
          className={
            'flex items-center gap-2 font-mono text-[11px] font-semibold ' +
            'uppercase tracking-[0.12em] text-ink/70'
          }
        >
          <Keyboard className="h-4 w-4" aria-hidden="true" />
          键盘就是遥控器
        </p>
        <dl className="mt-3 grid grid-cols-2 gap-2">
          {teacherMode.keys.map((item) => (
            <div
              key={item.key}
              className={
                'flex min-h-[44px] items-center justify-between gap-2 rounded-lg ' +
                'border border-ink/20 bg-card px-3 py-2'
              }
            >
              <dt className="font-mono text-xs font-bold">{item.key}</dt>
              <dd className="text-right text-xs text-ink/75">{item.action}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-ink/75">
          在本页按方向键或空格可前后翻阅当前路径站点，不会自动勾选完成；Esc 在任意输入位置都能退出投影。
        </p>
        <p className="mt-2 text-xs leading-relaxed text-ink/75">{teacherMode.note}</p>
        {feedback && (
          <p className="mt-3 rounded-lg border-2 border-coral bg-card p-3 text-sm" role="status">
            {feedback}
          </p>
        )}
      </div>
    </section>
  );
}