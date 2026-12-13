import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, Download, Play, Printer, Trash2 } from 'lucide-react';
import { questionById, TOPIC_LABELS, TYPE_LABELS, DIFFICULTY_LABELS } from '../../content/quiz';
import { downloadJson } from '../../store';
import { useQuizStore } from '../../store/useQuizStore';
import { play } from '../../lib/sound';
import { formatDue, formatWhen } from './examUtils';

interface WrongBookProps {
  /** 按到期优先的顺序开始复习全部错题。 */
  onPracticeAll: () => void;
  /** 只练其中一道。 */
  onPracticeOne: (qid: string) => void;
}

/** 错题本：自动收录答错的题，按到期先后排列，支持移除、导出与打印。 */
export function WrongBook({ onPracticeAll, onPracticeOne }: WrongBookProps) {
  const wrong = useQuizStore((s) => s.wrong);
  const reviewCorrect = useQuizStore((s) => s.reviewCorrect);
  const removeWrong = useQuizStore((s) => s.removeWrong);
  // 到期优先：nextAt 越小越靠前，已到期的自然排在最前。
  const entries = Object.values(wrong).sort((a, b) => a.nextAt - b.nextAt);
  const now = Date.now();
  const dueCount = entries.filter((e) => e.nextAt <= now).length;

  const exportBook = () => {
    const items = entries
      .map((entry) => {
        const q = questionById(entry.qid);
        if (!q) return null;
        return {
          id: q.id,
          stem: q.stem,
          options: q.options,
          answer: q.answer,
          explain: q.explain,
          topic: TOPIC_LABELS[q.topic],
          type: TYPE_LABELS[q.type],
          difficulty: DIFFICULTY_LABELS[q.difficulty],
          points: q.points,
          source: q.source,
          wrongCount: entry.wrongCount,
          box: entry.box,
          lastAt: formatWhen(entry.lastAt),
        };
      })
      .filter(Boolean);
    downloadJson('细胞图谱-错题本.json', {
      app: 'plant-cell-atlas',
      kind: 'wrong-book',
      count: items.length,
      items,
    });
    play('good');
  };

  if (entries.length === 0) {
    return (
      <section className="riso-card p-6 text-center sm:p-10">
        <BookOpen className="mx-auto h-10 w-10 text-ink/50" aria-hidden="true" />
        <h2 className="mt-3 font-display text-2xl font-bold">错题本现在是空的</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink/80">
          答错的题会自动收录到这里，按“10 分钟 → 1 小时 → 1 天 → 3 天 → 7 天 → 21 天”的间隔排队复习；
          在复习中连续答对会逐步升级，掌握后自动毕业。
        </p>
        <Link
          to="/exam?mode=quick"
          className="riso-pill ink-press mt-5 inline-flex min-h-[44px] items-center gap-2 bg-coral px-5 py-2 text-sm font-semibold on-accent"
        >
          先去快测 5 题
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  return (
    <>
      <div className="space-y-4 print:hidden">
        <section className="riso-card flex flex-wrap items-center gap-3 p-4 sm:p-5">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold">
              {entries.length} 道错题 · {dueCount > 0 ? `${dueCount} 道已到期` : '没有到期的题'}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/80">
              按到期先后排列；复习中答对会升一个复习盒并顺延到期时间，全部升满即毕业。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onPracticeAll}
              className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-coral px-4 py-2 text-sm font-semibold on-accent"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              开始复习（{entries.length} 题）
            </button>
            <button
              type="button"
              onClick={exportBook}
              className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-butter px-4 py-2 text-sm font-semibold on-accent"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              导出错题本
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-card px-4 py-2 text-sm font-semibold"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              打印错题本
            </button>
          </div>
        </section>

        <ol className="space-y-3">
          {entries.map((entry) => {
            const q = questionById(entry.qid);
            if (!q) return null;
            const due = entry.nextAt <= now;
            return (
              <li key={entry.qid} className="riso-card p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="chip chip--accent">{TOPIC_LABELS[q.topic]}</span>
                  <span className="chip">{TYPE_LABELS[q.type]}</span>
                  <span className="chip">错了 {entry.wrongCount} 次</span>
                  <span className="chip">复习盒 {entry.box + 1} / 6</span>
                  <span
                    className={`chip ${due ? 'bg-coral on-accent' : ''}`}
                    title={`下次复习：${formatWhen(entry.nextAt)}`}
                  >
                    {formatDue(entry.nextAt, now)}
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-semibold leading-relaxed sm:text-base">{q.stem}</p>
                <p className="mt-1 font-mono text-[11px] text-ink/65">正确答案：{q.answer.join('、')}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onPracticeOne(entry.qid)}
                    className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-mint px-3.5 py-1.5 text-xs font-semibold on-accent sm:min-h-0"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    练这道题
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      reviewCorrect(entry.qid);
                      play('good');
                    }}
                    className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-card px-3.5 py-1.5 text-xs font-semibold sm:min-h-0"
                    title="不答题，直接标记为已掌握：升一个复习盒，升满后移出错题本"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    标为已掌握
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      removeWrong(entry.qid);
                      play('tick');
                    }}
                    className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-card px-3.5 py-1.5 text-xs font-semibold sm:min-h-0"
                    aria-label={`把「${q.stem}」从错题本移除`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    移除
                  </button>
                  {q.link && (
                    <Link
                      to={q.link.to}
                      className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-card px-3.5 py-1.5 text-xs font-semibold sm:min-h-0"
                    >
                      {q.link.label}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* 打印版：完整题干、选项、答案与解析，屏幕上不显示。 */}
      <div className="hidden print:block">
        <h1 className="font-display text-2xl font-bold">细胞世界树 · 错题本（{entries.length} 题）</h1>
        <ol className="mt-4 space-y-5">
          {entries.map((entry, i) => {
            const q = questionById(entry.qid);
            if (!q) return null;
            return (
              <li key={entry.qid} className="break-inside-avoid border-b border-ink/30 pb-4">
                <p className="font-semibold leading-relaxed">
                  {i + 1}.（{TOPIC_LABELS[q.topic]} · {TYPE_LABELS[q.type]}）{q.stem}
                </p>
                <ul className="mt-1.5 space-y-0.5 text-sm">
                  {q.options.map((opt) => (
                    <li key={opt.key}>
                      {opt.key}. {opt.text}
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-sm font-semibold">答案：{q.answer.join('、')}</p>
                <p className="mt-1 text-sm leading-relaxed">解析：{q.explain}</p>
                <p className="mt-1 text-xs">考点：{q.points.join('；')}（已错 {entry.wrongCount} 次）</p>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}