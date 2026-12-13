import { useEffect } from 'react';
import { ArrowDown, BookMarked, Database, Route } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { ClassroomTools } from '../components/classroom/ClassroomTools';
import { DataManager } from '../components/classroom/DataManager';
import { GlossaryPanel } from '../components/classroom/GlossaryPanel';
import { LearningPaths } from '../components/classroom/LearningPaths';
import { SectionHeading } from '../components/classroom/SectionHeading';
import { TeacherConsole } from '../components/classroom/TeacherConsole';
import { Breadcrumbs } from '../components/layout/Chrome';
import { classroomPage, learningPaths } from '../content/classroom';
import { glossary } from '../content/glossary';
import { isReducedMotion } from '../store/useAppStore';

export default function ClassroomPage() {
  const location = useLocation();
  const stopCount = learningPaths.reduce((sum, path) => sum + path.stops.length, 0);

  useEffect(() => {
    if (!location.hash) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({
        block: 'start',
        behavior: isReducedMotion() ? 'auto' : 'smooth',
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash]);

  return (
    <main className="mx-auto max-w-[1440px] px-4 pb-24 pt-6 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: classroomPage.title }]} />

      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(360px,0.88fr)]">
        <header className="riso-card relative flex flex-col overflow-hidden p-6 sm:p-8 lg:p-10">
          <div className="absolute inset-y-0 left-5 w-px bg-coral/60 sm:left-7" aria-hidden="true" />
          <div
            className={
              'absolute right-0 top-0 h-24 w-24 border-b-2 border-l-2 ' +
              'border-ink/10 bg-butter/25 ' +
              '[clip-path:polygon(100%_0,100%_100%,0_0)]'
            }
            aria-hidden="true"
          />
          <div className="relative pl-5 sm:pl-7">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/65">
              {classroomPage.kicker}
            </p>
            <h1
              className={
                'mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.06] ' +
                'tracking-tight sm:text-5xl lg:text-6xl'
              }
            >
              把微观世界，
              <span className="mt-1 block text-leaf">带进每一间教室。</span>
            </h1>
            <p
              className={
                'mt-5 max-w-2xl font-display text-lg italic leading-relaxed ' +
                'text-ink/80 sm:text-xl'
              }
            >
              {classroomPage.lede}
            </p>

            <dl className="mt-7 grid grid-cols-3 border-y-2 border-ink py-4">
              <div className="pr-3">
                <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/60">
                  学习路径
                </dt>
                <dd className="mt-1 font-display text-2xl font-bold sm:text-3xl">
                  {learningPaths.length}
                </dd>
              </div>
              <div className="border-l-2 border-dashed border-ink/25 px-3">
                <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/60">
                  完整站点
                </dt>
                <dd className="mt-1 font-display text-2xl font-bold sm:text-3xl">{stopCount}</dd>
              </div>
              <div className="border-l-2 border-dashed border-ink/25 pl-3">
                <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/60">
                  中英术语
                </dt>
                <dd className="mt-1 font-display text-2xl font-bold sm:text-3xl">
                  {glossary.length}
                </dd>
              </div>
            </dl>

            <nav aria-label="本页教案索引" className="mt-5 flex flex-wrap gap-2">
              <a
                href="#paths"
                className={
                  'riso-pill ink-press inline-flex min-h-[44px] items-center gap-2 ' +
                  'bg-coral px-4 py-2 text-sm font-bold on-accent'
                }
              >
                <Route className="h-4 w-4" aria-hidden="true" />
                学习路径
              </a>
              <a
                href="#glossary"
                className={
                  'riso-pill ink-press inline-flex min-h-[44px] items-center gap-2 ' +
                  'bg-card px-4 py-2 text-sm font-semibold'
                }
              >
                <BookMarked className="h-4 w-4" aria-hidden="true" />
                查术语
              </a>
              <a
                href="#data"
                className={
                  'riso-pill ink-press inline-flex min-h-[44px] items-center gap-2 ' +
                  'bg-card px-4 py-2 text-sm font-semibold'
                }
              >
                <Database className="h-4 w-4" aria-hidden="true" />
                管数据
              </a>
            </nav>
          </div>
          <p
            className={
              'relative mt-auto hidden pl-7 pt-8 font-mono text-[10px] uppercase ' +
              'tracking-[0.14em] text-ink/50 lg:block'
            }
          >
            教师备课本 · 学习控制台 · 本地优先
          </p>
        </header>

        <TeacherConsole />
      </div>

      <LearningPaths />
      <GlossaryPanel />

      <section id="data" aria-labelledby="data-title" className="mt-14 scroll-mt-20">
        <SectionHeading
          index="03"
          eyebrow="学习档案与课堂设置"
          titleId="data-title"
          title={classroomPage.data}
          description="把进度带走，也把控制权留在自己手里。导入前先校验文件，清空必须再次确认，任何操作都不会上传学习记录。"
          aside={
            <span className="chip">
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              JSON 本地备份
            </span>
          }
        />
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.65fr)]">
          <DataManager />
          <ClassroomTools />
        </div>
      </section>

      <p
        className={
          'mt-10 border-t border-dashed border-ink/25 pt-5 text-center ' +
          'font-mono text-[11px] leading-relaxed text-ink/55'
        }
      >
        路径勾选、投影偏好、动画开关与学习档案均由现有 store 持久化到 localStorage。
      </p>
    </main>
  );
}
