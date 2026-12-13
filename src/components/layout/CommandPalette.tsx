import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import {journey} from '../../content/journey';
import { structures } from '../../content/atlas';
import { labs } from '../../content/labs';
import { processes } from '../../content/processes';
import { site } from '../../content/site';
import type { GlossaryTerm, QuizQuestion } from '../../content/types';
import { useDialog } from '../../lib/useDialog';

export interface PaletteItem {
  id: string;
  kind: '章节' | '结构' | '过程' | '实验' | '题目' | '术语';
  title: string;
  sub: string;
  to: string;
  keywords: string;
}

const BASE_ITEMS: PaletteItem[] = [
  ...site.chapters.map((c) => ({
    id: `chapter-${c.id}`,
    kind: '章节' as const,
    title: c.label,
    sub: c.universe,
    to: c.to,
    keywords: `${c.label} ${c.short} ${c.desc}`,
  })),
  {id:'scale',kind:'章节',title:'尺度宇宙',sub:'对数标尺',keywords:'尺度 大小 比例 纳米 微米',to:'/scale'},
  {id:'mito',kind:'章节',title:'线粒体剧场',sub:'有氧呼吸',keywords:'电子传递 ATP 合酶',to:'/theater/mitochondrion'},
  ...journey.stops.map(s=>({id:'stop-'+s.id,kind:'章节' as const,title:'十的次方 · '+s.title,sub:s.sizeDisplay,keywords:s.caption,to:'/?stop='+s.id})),
  ...structures.map((s) => ({
    id: `structure-${s.id}`,
    kind: '结构' as const,
    title: s.name,
    sub: `${s.en} · ${s.tags.join(' / ')}`,
    to: s.id === 'overview' ? '/atlas' : `/atlas?focus=${s.id}`,
    keywords: `${s.name} ${s.short} ${s.en} ${s.tags.join(' ')} ${s.summary}`,
  })),
  ...processes.flatMap((p) => [
    {
      id: `process-${p.meta.id}`,
      kind: '过程' as const,
      title: p.meta.title,
      sub: p.meta.short,
      to: `/processes/${p.meta.id}`,
      keywords: `${p.meta.title} ${p.meta.short} ${p.meta.lede}`,
    },
    ...p.steps.map((step) => ({
      id: `step-${p.meta.id}-${step.id}`,
      kind: '过程' as const,
      title: `${p.meta.short} · ${step.title}`,
      sub: step.where,
      to: `/processes/${p.meta.id}?step=${step.number}`,
      keywords: `${p.meta.short} ${step.title} ${step.where} ${step.summary}`,
    })),
  ]),
  ...labs.map((l) => ({
    id: `lab-${l.id}`,
    kind: '实验' as const,
    title: l.title,
    sub: l.purpose,
    to: `/lab/${l.id}`,
    keywords: `${l.title} ${l.short} ${l.purpose} ${l.materials.join(' ')}`,
  })),
];

let extraItems: PaletteItem[] | null = null;

async function loadExtra(): Promise<PaletteItem[]> {
  if (extraItems) return extraItems;
  const [quiz, glossary] = await Promise.all([
    import('../../content/quiz'),
    import('../../content/glossary'),
  ]);
  const questions: QuizQuestion[] = quiz.questions;
  const terms: GlossaryTerm[] = glossary.glossary;
  extraItems = [
    ...questions.map((q) => ({
      id: `quiz-${q.id}`,
      kind: '题目' as const,
      title: q.stem.length > 44 ? `${q.stem.slice(0, 44)}…` : q.stem,
      sub: `${quiz.TOPIC_LABELS[q.topic]} · ${quiz.TYPE_LABELS[q.type]}`,
      to: `/exam?mode=topic&topic=${q.topic}&q=${q.id}`,
      keywords: `${q.id} ${q.stem} ${q.points.join(' ')}`,
    })),
    ...terms.map((t) => ({
      id: `term-${t.id}`,
      kind: '术语' as const,
      title: t.zh,
      sub: t.en,
      to: t.to,
      keywords: `${t.zh} ${t.en} ${t.explain}`,
    })),
  ];
  return extraItems;
}

/** 全局命令面板（Ctrl/Cmd+K）：搜索任意结构、过程、实验、题目与术语并直达。 */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const [extra, setExtra] = useState<PaletteItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useDialog(open, dialogRef, onClose, inputRef);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCursor(0);
    loadExtra().then(setExtra).catch(() => setExtra([]));
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BASE_ITEMS.slice(0, 12);
    const all = [...BASE_ITEMS, ...extra];
    const hits = all.filter(
      (item) => item.title.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q),
    );
    // 标题命中的排在前面。
    hits.sort((a, b) => {
      const at = a.title.toLowerCase().includes(q) ? 0 : 1;
      const bt = b.title.toLowerCase().includes(q) ? 0 : 1;
      return at - bt;
    });
    return hits;
  }, [query, extra]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  if (!open) return null;

  const go = (item: PaletteItem) => {
    onClose();
    navigate(item.to);
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[10vh]"
      role="dialog"
      aria-modal="true"
      aria-label="全局搜索"
    >
      <button
        type="button"
        aria-label={site.ui.close}
        className="absolute inset-0 bg-ink/40"
        onClick={onClose}
      />
      <div className="riso-card relative z-10 w-full max-w-[640px] overflow-hidden">
        <div className="flex items-center gap-2 border-b-2 border-ink px-3">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(items.length - 1, c + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              } else if (e.key === 'Enter' && items[cursor]) {
                e.preventDefault();
                go(items[cursor]);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              }
            }}
            placeholder="搜索结构、过程、实验、题目、术语…"
            role="combobox"
            aria-label="搜索"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-activedescendant={items[cursor] ? `palette-option-${items[cursor].id}` : undefined}
            className="h-12 w-full bg-transparent text-sm outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={site.ui.close}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-butter/50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul id="palette-results" className="max-h-[56vh] overflow-y-auto p-2" role="listbox" aria-label="搜索结果">
          {items.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-ink/70">没有找到匹配的内容。</li>
          )}
          {items.map((item, i) => (
            <li key={item.id}>
              <button
                id={`palette-option-${item.id}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={i === cursor}
                onMouseEnter={() => setCursor(i)}
                onClick={() => go(item)}
                className={`flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left ${
                  i === cursor ? 'bg-butter/60' : ''
                }`}
              >
                <span className="shrink-0 rounded-full border-2 border-ink/30 px-2 py-0.5 font-mono text-[10px]">
                  {item.kind}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{item.title}</span>
                  <span className="block truncate text-xs text-ink/70">{item.sub}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
