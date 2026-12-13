import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { site } from '../../content/site';

export function Footer() {
  return (
    <footer className="mt-16 border-t-2 border-ink bg-card">
      <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-10 lg:grid-cols-[1.4fr_1fr_1fr] lg:px-6">
        <div>
          <p className="font-display text-xl font-bold">{site.title}</p>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/80">{site.footer.disclaimer}</p>
          <p className="mt-3 font-mono text-[11px] text-ink/70">{site.footer.credit}</p>
        </div>

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">章节</p>
          <ul className="mt-2 space-y-1.5">
            {site.chapters.map((chapter) => (
              <li key={chapter.id}>
                <Link
                  to={chapter.to}
                  className="inline-flex min-h-[44px] items-center text-sm font-semibold text-ink/85 underline-offset-4 hover:underline lg:min-h-0"
                >
                  {chapter.universe} · {chapter.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">
            {site.footer.accuracy}
          </p>
          <ul className="mt-2 space-y-1.5">
            {site.footer.accuracyItems.map((item) => (
              <li key={item} className="flex gap-2 text-sm leading-relaxed text-ink/80">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="riso-pill ink-press mt-4 inline-flex min-h-[44px] items-center gap-1.5 bg-card px-3 text-xs font-semibold lg:min-h-0 lg:py-1.5"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            {site.footer.backTop}
          </button>
        </div>
      </div>
    </footer>
  );
}
