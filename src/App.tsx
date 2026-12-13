import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppEffects, BackToTop, TeacherExit } from './components/layout/Chrome';
import { AppErrorBoundary } from './components/layout/AppErrorBoundary';
import { CommandPalette } from './components/layout/CommandPalette';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { site } from './content/site';

// 每一章独立代码分割与懒加载。
const HomePage = lazy(() => import('./pages/HomePage'));
const AtlasPage = lazy(() => import('./pages/AtlasPage'));
const ScalePage = lazy(() => import('./pages/ScalePage'));
const TheaterPage = lazy(() => import('./pages/TheaterPage'));
const ProcessPage = lazy(() => import('./pages/ProcessPage'));
const LabPage = lazy(() => import('./pages/LabPage'));
const ExamPage = lazy(() => import('./pages/ExamPage'));
const ClassroomPage = lazy(() => import('./pages/ClassroomPage'));

function ChapterLoading() {
  if(window.location.pathname==='/')return <div className="first-plate"><img src="/first-frame.webp" alt="植物细胞剖面图"/><b>{site.title}</b></div>;
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-16 lg:px-6" role="status" aria-live="polite">
      <p className="font-mono text-xs uppercase tracking-[0.08em] text-ink/70">{site.ui.loading}</p>
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-16 lg:px-6">
      <h1 className="font-display text-3xl font-bold">这一页不存在</h1>
      <p className="mt-2 text-sm text-ink/80">从章节导航重新出发，或者回到十的次方之旅。</p>
    </div>
  );
}

export default function App() {
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <BrowserRouter>
      <a href="#main-content" className="skip-link">跳到主要内容</a>
      <AppEffects />
      <Header onOpenSearch={() => setPalette(true)} />
      <div id="main-content" tabIndex={-1}>
        <AppErrorBoundary>
          <Suspense fallback={<ChapterLoading />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/journey" element={<Navigate to="/" replace />} />
              <Route path="/atlas" element={<AtlasPage />} />
              <Route path="/scale" element={<ScalePage />} />
              <Route path="/theater/:id" element={<TheaterPage />} />
              <Route path="/theater" element={<Navigate to="/theater/chloroplast" replace />} />
              <Route path="/processes/:id" element={<ProcessPage />} />
              <Route path="/processes" element={<Navigate to="/processes/photosynthesis" replace />} />
              <Route path="/lab/:id" element={<LabPage />} />
              <Route path="/lab" element={<Navigate to="/lab/pigment" replace />} />
              <Route path="/exam" element={<ExamPage />} />
              <Route path="/classroom" element={<ClassroomPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AppErrorBoundary>
      </div>
      <Footer />
      <TeacherExit />
      <BackToTop />
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </BrowserRouter>
  );
}
