import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  Menu,
  Monitor,
  Moon,
  Search,
  Sparkles,
  Settings2,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { site } from '../../content/site';
import { useAppStore, type QualitySetting } from '../../store/useAppStore';
import { play } from '../../lib/sound';
import { useDialog } from '../../lib/useDialog';
import {BackToTop} from './Chrome';

const QUALITY_OPTIONS: Array<{ id: QualitySetting; label: string }> = [
  { id: 'auto', label: site.ui.qualityAuto },
  { id: 'cinema', label: site.ui.qualityCinema },
  { id: 'balanced', label: site.ui.qualityBalanced },
  { id: 'eco', label: site.ui.qualityEco },
];

export function Header({ onOpenSearch }: { onOpenSearch: () => void }) {
  const [settings,setSettings]=useState(false);
  const [drawer, setDrawer] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const theme = useAppStore((s) => s.theme);
  const sound = useAppStore((s) => s.sound);
  const teacher = useAppStore((s) => s.teacher);
  const motion = useAppStore((s) => s.motion);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setSound = useAppStore((s) => s.setSound);
  const setTeacher = useAppStore((s) => s.setTeacher);
  const setMotion = useAppStore((s) => s.setMotion);
  useDialog(drawer, drawerRef, () => setDrawer(false));

  useEffect(() => {
    setDrawer(false);
    setSettings(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  const iconButton = 'top-tool ink-press grid h-11 w-11 shrink-0 place-items-center';
  useEffect(()=>{
    if(!settings)return;
    const close=(e:Event)=>{if(!(e.target as HTMLElement).closest('.site-settings'))setSettings(false)};
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setSettings(false)};
    document.addEventListener('pointerdown',close);
    document.addEventListener('keydown',esc);
    return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',esc)};
  },[settings]);

  return (
    <>
      <header className="site-top sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur-sm">
        <div className="site-top-inner">
          <Link to="/" className="flex shrink-0 items-center gap-2">
            <img src="/tree.svg" alt="" width="44" height="44" />
            <span className="wordmark">{site.brand}</span>
          </Link>

          <nav className="site-nav hidden lg:flex" aria-label="章节导航">
            {site.chapters.map((chapter) => (
              <NavLink key={chapter.id} to={chapter.to} title={chapter.label}
                className={location.pathname===chapter.to || (chapter.id!=='journey' && location.pathname.split('/')[1]===chapter.to.split('/')[1]) || (location.pathname==='/scale' && chapter.id==='atlas')?'here':''}>
                {chapter.short}
              </NavLink>
            ))}
          </nav>

          <div className="top-tools flex items-center">
            <BackToTop compact/>
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label={site.ui.search}
              className="top-search hidden sm:flex">
              <Search size={19} />
              <kbd className="hidden xl:inline">Ctrl K</kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                play('tick');
                toggleTheme();
              }}
              aria-label={`${site.ui.theme}：${theme === 'riso' ? site.ui.themeRiso : site.ui.themeTheater}`}
              title={`${site.ui.theme}：${theme === 'riso' ? site.ui.themeRiso : site.ui.themeTheater}`}
              className={`${iconButton} teacher-hide`}
            >
              {theme === 'riso' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setSound(!sound)}
              aria-pressed={sound}
              aria-label={sound ? site.ui.soundOn : site.ui.soundOff}
              title={sound ? site.ui.soundOn : site.ui.soundOff}
              className={`${iconButton} teacher-hide`}
            >
              {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <div className="site-settings relative hidden lg:block teacher-hide">
              <button className={iconButton} onClick={()=>setSettings(!settings)} aria-expanded={settings} title="显示设置" aria-label="显示设置"><Settings2 size={20}/></button>
              {settings && <div className="riso-card absolute right-0 top-full w-72 space-y-3 p-4">
                <QualityPicker/>
                <button className="flex items-center gap-2 py-2" aria-pressed={motion} onClick={()=>setMotion(!motion)}><Activity size={18}/>{motion ? site.ui.motionOn : site.ui.motionOff}</button>
                <button className="flex items-center gap-2 py-2" onClick={()=>{setTeacher(true);setSettings(false)}}><Monitor size={18}/>{site.ui.teacher}</button>
              </div>}
            </div>
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-expanded={drawer}
              aria-controls="chapter-drawer"
              aria-label={site.ui.menu}
              className={`${iconButton} lg:hidden`}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={site.ui.menu}>
          <button
            type="button"
            aria-label={site.ui.close}
            className="absolute inset-0 bg-ink/40"
            onClick={() => setDrawer(false)}
          />
          <div
            ref={drawerRef}
            id="chapter-drawer"
            tabIndex={-1}
            className="absolute inset-y-0 right-0 flex w-[min(360px,88vw)] flex-col gap-4 overflow-y-auto border-l-2 border-ink bg-paper p-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-lg font-bold">{site.brand}</span>
              <button
                type="button"
                onClick={() => setDrawer(false)}
                aria-label={site.ui.close}
                className="riso-pill ink-press grid h-11 w-11 place-items-center bg-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-2" aria-label="章节导航">
              {site.chapters.map((chapter) => (
                <NavLink
                  key={chapter.id}
                  to={chapter.to}
                  end={chapter.to === '/'}
                  className={({ isActive }) =>
                    `riso-card block min-h-[44px] p-3 ${isActive ? 'bg-butter/40' : ''}`
                  }
                >
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/70">
                    {chapter.universe}
                  </span>
                  <span className="mt-0.5 block font-display text-base font-semibold">
                    {chapter.label}
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-ink/75">{chapter.desc}</span>
                </NavLink>
              ))}
              <Link to="/scale" className="riso-card block min-h-[44px] p-3">尺度宇宙</Link>
              <Link to="/theater/mitochondrion" className="riso-card block min-h-[44px] p-3">线粒体剧场</Link>
            </nav>

            <div className="riso-card space-y-3 p-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">设置</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-card px-3 text-xs font-semibold"
                >
                  <Sparkles className="h-4 w-4" />
                  {theme === 'riso' ? site.ui.themeRiso : site.ui.themeTheater}
                </button>
                <button
                  type="button"
                  onClick={() => setSound(!sound)}
                  aria-pressed={sound}
                  className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-card px-3 text-xs font-semibold"
                >
                  {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  {sound ? site.ui.soundOn : site.ui.soundOff}
                </button>
                <button
                  type="button"
                  onClick={() => setTeacher(!teacher)}
                  aria-pressed={teacher}
                  className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-card px-3 text-xs font-semibold"
                >
                  <Monitor className="h-4 w-4" />
                  {site.ui.teacher}
                </button>
                <button
                  type="button"
                  onClick={() => setMotion(!motion)}
                  aria-pressed={motion}
                  className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-card px-3 text-xs font-semibold"
                >
                  <Activity className="h-4 w-4" />
                  {motion ? site.ui.motionOn : site.ui.motionOff}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawer(false);
                    onOpenSearch();
                  }}
                  className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-card px-3 text-xs font-semibold"
                >
                  <Search className="h-4 w-4" />
                  搜索
                </button>
              </div>
              <QualityPicker />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function QualityPicker() {
  const quality = useAppStore((s) => s.quality);
  const autoQuality = useAppStore((s) => s.autoQuality);
  const setQuality = useAppStore((s) => s.setQuality);
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">
        {site.ui.quality}
        {quality === 'auto' && ` · ${site.ui.qualityAuto}（${
          QUALITY_OPTIONS.find((o) => o.id === autoQuality)?.label
        }）`}
      </p>
      <div className="mt-1.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label={site.ui.quality}>
        {QUALITY_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={quality === option.id}
            data-active={quality === option.id}
            onClick={() => setQuality(option.id)}
            className="riso-pill ink-press min-h-[44px] bg-card px-3 text-xs font-semibold lg:min-h-0 lg:py-1.5"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
