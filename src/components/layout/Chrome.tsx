import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUp, ChevronRight, LogOut } from 'lucide-react';
import { site } from '../../content/site';
import { applySeo } from '../../lib/seo';
import { syncSound } from '../../lib/sound';
import { useAppStore } from '../../store/useAppStore';

/** 把主题、动画开关、投影模式与声音同步到文档根节点，并在路由变化时更新 SEO。 */
export function AppEffects() {
  const theme = useAppStore((s) => s.theme);
  const motion = useAppStore((s) => s.motion);
  const teacher = useAppStore((s) => s.teacher);
  const sound = useAppStore((s) => s.sound);
  const markVisited = useAppStore((s) => s.markVisited);
  const location = useLocation();
  const first = useRef(true);
  useEffect(()=>{
    const query=window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply=()=>{document.documentElement.dataset.motion=motion&&!query.matches?'on':'off'};
    query.addEventListener('change',apply);
    apply();
    return ()=>query.removeEventListener('change',apply);
  },[motion]);

  useEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = theme;
    if (first.current) return;
    html.classList.add('theme-switching');
    const timer = window.setTimeout(() => html.classList.remove('theme-switching'), 650);
    return () => {
      window.clearTimeout(timer);
      html.classList.remove('theme-switching');
    };
  }, [theme]);



  useEffect(() => {
    document.documentElement.dataset.teacher = teacher ? 'true' : 'false';
  }, [teacher]);

  useEffect(() => {
    syncSound(sound);
    return () => {
      if (!sound) return;
    };
  }, [sound]);

  useEffect(() => {
    first.current = false;
  }, []);

  useEffect(() => {
    applySeo(location.pathname);
    markVisited(location.pathname);
    if (!location.hash) window.scrollTo({top:0,behavior:'instant'});
    else {
      const anchor=decodeURIComponent(location.hash.slice(1));
      const scroll=()=>document.getElementById(anchor)?.scrollIntoView({block:'start'});
      const pending=new MutationObserver(()=>{if(document.getElementById(anchor)){scroll();pending.disconnect()}});
      if(document.getElementById(anchor))scroll();
      else pending.observe(document.body,{childList:true,subtree:true});
      return ()=>pending.disconnect();
    }
  }, [location.pathname, location.hash, markVisited]);

  useEffect(() => {
    if (!teacher) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        useAppStore.getState().setTeacher(false);
      } else if (event.key.toLowerCase() === 'f') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
        else void document.documentElement.requestFullscreen?.().catch(() => undefined);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [teacher]);

  return null;
}

export interface Crumb {
  label: string;
  to?: string;
}

/** 每章面包屑。 */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label={site.ui.breadcrumb} className="mb-3">
      <ol className="flex flex-wrap items-center gap-1 font-mono text-[11px] text-ink/70">
        <li>
          <Link to="/" className="hover:text-ink hover:underline">
            {site.ui.home}
          </Link>
        </li>
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-1">
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            {item.to ? (
              <Link to={item.to} className="hover:text-ink hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** 投影模式下始终保留明显的退出入口。 */
export function TeacherExit() {
  const teacher = useAppStore((s) => s.teacher);
  const setTeacher = useAppStore((s) => s.setTeacher);
  if (!teacher) return null;
  return (
    <button
      type="button"
      onClick={() => setTeacher(false)}
      className="riso-pill no-print fixed bottom-4 left-4 z-40 flex min-h-[44px] items-center gap-2 bg-butter px-4 text-sm font-bold on-accent"
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      退出投影模式 · Esc
    </button>
  );
}

/** 回到顶部。 */
export function BackToTop({compact=false}:{compact?:boolean}) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 640);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!show) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'auto' })}
      aria-label={site.footer.backTop}
      className={compact
        ? 'top-tool ink-press no-print grid shrink-0 place-items-center lg:hidden'
        : 'riso-pill ink-press no-print fixed bottom-4 right-4 z-30 hidden h-11 w-11 place-items-center bg-butter on-accent lg:grid'}
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}
