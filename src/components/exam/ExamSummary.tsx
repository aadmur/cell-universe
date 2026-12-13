import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Check, Flame, RotateCcw, X } from 'lucide-react';
import type { QuizQuestion } from '../../content/types';
import type { QuizMode } from '../../store/useQuizStore';
import { formatClock, MODE_LABELS, sessionBestStreak, type SessionResult } from './examUtils';

interface ExamSummaryProps {
  queue: QuizQuestion[];
  results: Record<string, SessionResult>;
  mode: QuizMode;
  timedOut: boolean;
  /** 本场用时（秒）。 */
  elapsed: number;
  onRestart: () => void;
  onExit: () => void;
  onLocate: (index: number) => void;
}

/** 一场练习的结束总结：成绩、连击、逐题回顾与下一步推荐。 */
export function ExamSummary({ queue, results, mode, timedOut, elapsed, onRestart, onExit, onLocate }: ExamSummaryProps) {
  const answered = queue.filter((q) => results[q.id]);
  const correct = answered.filter((q) => results[q.id].correct);
  const wrongOnes = answered.filter((q) => !results[q.id].correct);
  const rate = answered.length > 0 ? Math.round((correct.length / answered.length) * 100) : 0;
  const best = sessionBestStreak(queue, results);

  return (
    <section className="riso-card p-4 sm:p-6" aria-label="本场总结" aria-live="polite">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">
        {MODE_LABELS[mode]} · {timedOut ? '时间到，自动交卷' : '本场完成'}
      </p>
      <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
        {correct.length} / {queue.length} 题答对
        {answered.length < queue.length && (
          <span className="ml-2 font-sans text-sm font-normal text-ink/70">（已答 {answered.length} 题）</span>
        )}
      </h2>

      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: '正确率', value: `${rate}%` },
          { label: '用时', value: formatClock(elapsed) },
          { label: '最高连击', value: `${best} 连` },
          { label: '待复习错题', value: `${wrongOnes.length} 题` },
        ].map((item) => (
          <div key={item.label} className="rounded-[12px] border-2 border-ink bg-paper px-3 py-2.5">
            <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/70">{item.label}</dt>
            <dd className="mt-1 font-display text-xl font-semibold">{item.value}</dd>
          </div>
        ))}
      </dl>

      {best >= 3 && (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-leaf">
          <Flame className="h-4 w-4" aria-hidden="true" />
          状态很好，一口气连对 {best} 题！
        </p>
      )}

      <ol className="mt-5 space-y-2">
        {queue.map((q, i) => {
          const r = results[q.id];
          return (
            <li key={q.id}>
              <button
                type="button"
                onClick={() => onLocate(i)}
                className="flex w-full items-center gap-3 rounded-[12px] border-2 border-ink/40 bg-card px-3 py-2.5 text-left transition-colors hover:bg-butter/20"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-ink font-mono text-xs font-semibold">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{q.stem}</span>
                {r ? (
                  <span
                    className={`flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold ${r.correct ? 'text-leaf' : 'text-coral'}`}
                  >
                    {r.correct ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
                    {r.selected.join('')}
                  </span>
                ) : (
                  <span className="shrink-0 font-mono text-[11px] text-ink/60">未作答</span>
                )}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRestart}
          className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-coral px-4 py-2 text-sm font-semibold on-accent"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          重新开始
        </button>
        {wrongOnes.length > 0 && (
          <Link
            to="/exam?mode=wrong"
            className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-butter px-4 py-2 text-sm font-semibold on-accent"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            去错题本复习
          </Link>
        )}
        <button
          type="button"
          onClick={onExit}
          className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-card px-4 py-2 text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {mode === 'wrong' ? '返回错题本' : '返回考试中心'}
        </button>
        {wrongOnes.length > 0 && wrongOnes[0].link && (
          <Link
            to={wrongOnes[0].link.to}
            className="riso-pill ink-press flex min-h-[44px] items-center gap-2 bg-mint px-4 py-2 text-sm font-semibold on-accent"
          >
            {wrongOnes[0].link.label}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  );
}