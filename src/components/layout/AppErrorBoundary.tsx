import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  failed: boolean;
}

/** 分章懒加载或渲染失败时保留可恢复的章节导航，而不是留下空白页。 */
export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('章节渲染失败', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-[760px] px-4 py-16">
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-ink/70">章节暂时未能展开</p>
        <h1 className="mt-2 font-display text-3xl font-bold">这张标本需要重新装片</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink/80">
          可能是离线资源尚未缓存完整。请重试；若仍然失败，可回到主线继续学习。
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            className="riso-pill min-h-[44px] bg-coral px-4 text-sm font-semibold on-accent"
            onClick={() => window.location.reload()}
          >
            重新加载本章
          </button>
          <a className="riso-pill flex min-h-[44px] items-center bg-card px-4 text-sm font-semibold" href="/">
            回到十的次方之旅
          </a>
        </div>
      </main>
    );
  }
}