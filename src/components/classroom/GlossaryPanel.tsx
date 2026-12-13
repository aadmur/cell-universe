import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { classroomPage } from '../../content/classroom';
import { glossary } from '../../content/glossary';
import { SectionHeading } from './SectionHeading';

const PAGE_SIZE = 60;

/** 轻量分页代替虚拟列表：首屏只挂载 60 条，仍保留完整的 172 条检索。 */
export function GlossaryPanel() {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase();
    if (!keyword) return glossary;
    return glossary.filter((term) =>
      [term.zh, term.en, term.explain, term.id].some((value) =>
        value.toLocaleLowerCase().includes(keyword),
      ),
    );
  }, [query]);

  useEffect(() => setLimit(PAGE_SIZE), [query]);

  const visible = filtered.slice(0, limit);
  const remaining = Math.max(0, filtered.length - visible.length);

  return (
    <section id="glossary" aria-labelledby="glossary-title" className="mt-14 scroll-mt-20">
      <SectionHeading
        index="02"
        eyebrow="中英术语索引"
        titleId="glossary-title"
        title={classroomPage.glossary}
        description="按中文拼音顺序收录课堂术语。输入中文、英文、缩写或释义关键词，即可定位解释与第一次出现的场景。"
        aside={
          <span className="chip chip--accent">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            共 {glossary.length} 条
          </span>
        }
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="relative max-w-3xl">
          <label htmlFor="glossary-search" className="sr-only">
            {classroomPage.searchTerms}
          </label>
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/60"
            aria-hidden="true"
          />
          <input
            id="glossary-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="试试“类囊体”、ATP 或 membrane"
            autoComplete="off"
            className="field min-h-[52px] w-full py-3 pl-12 pr-12 text-base placeholder:text-ink/45"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="清空术语搜索"
              className={
                'absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 ' +
                'place-items-center rounded-full hover:bg-butter/50'
              }
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="font-mono text-xs text-ink/70 lg:text-right" role="status" aria-live="polite">
          {query.trim() ? `找到 ${filtered.length} 条匹配术语` : `收录 ${glossary.length} 条术语`}
          <span className="mt-1 block text-ink/60">
            {filtered.length > 0 ? `当前显示 ${visible.length} 条` : '没有可显示的条目'}
          </span>
        </p>
      </div>

      {visible.length > 0 ? (
        <ol className="mt-5 grid gap-3 md:grid-cols-2">
          {visible.map((term, index) => (
            <li key={term.id}>
              <article
                id={`term-${term.id}`}
                className="riso-card group flex h-full scroll-mt-24 flex-col p-4 sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 font-mono text-[11px] font-semibold text-ink/45">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-bold leading-snug">{term.zh}</h3>
                    <p className="mt-0.5 break-words font-mono text-xs leading-relaxed text-ink/60">
                      {term.en}
                    </p>
                  </div>
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-ink/80">{term.explain}</p>
                <Link
                  to={term.to}
                  className={
                    'mt-3 inline-flex min-h-[44px] w-fit items-center gap-1.5 rounded-full ' +
                    'px-2 text-xs font-semibold text-ink underline decoration-coral ' +
                    'decoration-2 underline-offset-4 hover:bg-butter/40'
                  }
                  aria-label={`前往“${term.zh}”首次出现的场景`}
                >
                  首次场景
                  <ArrowUpRight
                    className={
                      'h-4 w-4 transition-transform group-hover:translate-x-0.5 ' +
                      'group-hover:-translate-y-0.5'
                    }
                    aria-hidden="true"
                  />
                </Link>
              </article>
            </li>
          ))}
        </ol>
      ) : (
        <div className="riso-card mt-5 p-8 text-center">
          <Search className="mx-auto h-8 w-8 text-ink/45" aria-hidden="true" />
          <h3 className="mt-3 font-display text-xl font-bold">没有找到“{query.trim()}”</h3>
          <p className="mt-2 text-sm text-ink/70">可以缩短关键词，或改试英文缩写与中文全称。</p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="riso-pill ink-press mt-4 min-h-[44px] bg-butter px-4 py-2 text-sm font-semibold on-accent"
          >
            查看全部术语
          </button>
        </div>
      )}

      {remaining > 0 && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setLimit((current) => current + PAGE_SIZE)}
            className="riso-pill ink-press min-h-[44px] bg-card px-5 py-2 text-sm font-semibold"
          >
            再显示 {Math.min(PAGE_SIZE, remaining)} 条
          </button>
          <p className="font-mono text-[11px] text-ink/60">还有 {remaining} 条未展开</p>
        </div>
      )}
    </section>
  );
}