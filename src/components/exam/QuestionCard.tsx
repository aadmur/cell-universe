import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CheckCircle2, X, XCircle } from 'lucide-react';
import { DIFFICULTY_LABELS, TOPIC_LABELS, TYPE_LABELS } from '../../content/quiz';
import type { OptionKey, QuizQuestion } from '../../content/types';
import { play } from '../../lib/sound';
import { ExamChart } from './ExamChart';
import { exactMatch, type SessionResult } from './examUtils';

interface QuestionCardProps {
  question: QuizQuestion;
  number: number;
  total: number;
  /** 已提交的结果；存在即锁定本题，杜绝重复提交与重复记录。 */
  result?: SessionResult;
  /** 限时结束等场景下整体锁定。 */
  locked: boolean;
  onSubmit: (selected: OptionKey[]) => void;
  onNext: () => void;
}

/** 单题作答卡：单选 / 多选 / 判断 / 曲线题共用，提交前可改选，提交后展示通俗解析。 */
export function QuestionCard({ question, number, total, result, locked, onSubmit, onNext }: QuestionCardProps) {
  const [selected, setSelected] = useState<OptionKey[]>(result?.selected ?? []);
  const multi = question.type === 'multiple';
  const submitted = Boolean(result);
  const disabled = submitted || locked;
  const picked = result ? result.selected : selected;

  const toggle = useCallback(
    (key: OptionKey) => {
      if (disabled) return;
      play('tick');
      setSelected((prev) =>
        multi
          ? prev.includes(key)
            ? prev.filter((k) => k !== key)
            : [...prev, key]
          : [key],
      );
    },
    [disabled, multi],
  );

  const submit = useCallback(() => {
    if (disabled || selected.length === 0) return;
    onSubmit(selected);
  }, [disabled, selected, onSubmit]);

  // 键盘友好：1–4 或 A–D 选项，Enter 提交 / 进入下一题。
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const digit = ['1', '2', '3', '4'].indexOf(e.key);
      const letter = ['a', 'b', 'c', 'd'].indexOf(e.key.toLowerCase());
      const i = digit >= 0 ? digit : letter;
      if (i >= 0 && i < question.options.length) {
        e.preventDefault();
        toggle(question.options[i].key);
        return;
      }
      if (e.key === 'Enter') {
        // 焦点在按钮上时把 Enter 留给按钮自身，避免一次按键触发两个动作。
        if (t && t.tagName === 'BUTTON') return;
        e.preventDefault();
        if (!submitted) submit();
        else onNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [question, submitted, toggle, submit, onNext]);

  const optionState = (key: OptionKey): 'idle' | 'selected' | 'answer' | 'wrongPick' => {
    if (!submitted) return picked.includes(key) ? 'selected' : 'idle';
    if (question.answer.includes(key)) return 'answer';
    return result!.selected.includes(key) ? 'wrongPick' : 'idle';
  };

  return (
    <article className="riso-card p-4 sm:p-6" aria-label={`第 ${number} 题，共 ${total} 题`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="chip chip--accent">{TYPE_LABELS[question.type]}</span>
        <span className="chip">{TOPIC_LABELS[question.topic]}</span>
        <span className="chip">难度 · {DIFFICULTY_LABELS[question.difficulty]}</span>
        <span className="ml-auto font-mono text-[11px] text-ink/70">
          {number} / {total}
        </span>
      </div>

      <h2 className="mt-3 text-base font-semibold leading-relaxed sm:text-lg">{question.stem}</h2>

      {question.chart && <ExamChart spec={question.chart} />}

      {multi && !submitted && (
        <p className="mt-3 font-mono text-[11px] text-ink/70">
          多选题：全部选对才算对，多选、漏选均不得分。已选 {picked.length} 项。
        </p>
      )}

      <div className="mt-4 space-y-2" role="group" aria-label="选项">
        {question.options.map((opt) => {
          const state = optionState(opt.key);
          const cls =
            state === 'selected'
              ? 'border-ink bg-butter on-accent'
              : state === 'answer'
                ? 'border-leaf bg-leaf/20'
                : state === 'wrongPick'
                  ? 'border-coral bg-coral/15'
                  : 'border-ink/60 bg-card hover:bg-butter/25';
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => toggle(opt.key)}
              disabled={disabled}
              aria-pressed={picked.includes(opt.key)}
              className={`ink-press flex min-h-[44px] w-full items-start gap-3 rounded-[12px] border-2 px-3.5 py-3 text-left text-sm leading-relaxed disabled:cursor-default ${cls}`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-current font-mono text-xs font-semibold">
                {opt.key}
              </span>
              <span className="min-w-0 flex-1 break-words">{opt.text}</span>
              {state === 'answer' && (
                <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-leaf">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  正确答案
                </span>
              )}
              {state === 'wrongPick' && <X className="h-4 w-4 shrink-0 text-coral" aria-label="误选" />}
            </button>
          );
        })}
      </div>

      {!submitted && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={submit}
            disabled={picked.length === 0 || locked}
            className="riso-pill ink-press min-h-[44px] bg-coral px-5 py-2 text-sm font-semibold on-accent"
          >
            提交答案
          </button>
          <span className="font-mono text-[11px] text-ink/65">
            {picked.length === 0 ? '先选择，再提交（1–4 选项，Enter 提交）' : 'Enter 提交，提交后不可修改'}
          </span>
        </div>
      )}

      {result && (
        <div
          className={`mt-5 rounded-[12px] border-2 p-4 ${result.correct ? 'border-leaf bg-leaf/10' : 'border-coral bg-coral/10'}`}
          role="status"
          aria-live="polite"
        >
          <p className="flex items-center gap-2 font-display text-lg font-bold">
            {result.correct ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-leaf" aria-hidden="true" />
                答对了！
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-coral" aria-hidden="true" />
                再想想，这题已收入错题本
              </>
            )}
          </p>
          <p className="mt-1 font-mono text-xs text-ink/75">
            你的答案：{result.selected.join('、') || '（未选）'} · 正确答案：{question.answer.join('、')}
            {multi && !exactMatch(result.selected, question.answer) && '（多选需完全匹配）'}
          </p>

          <p className="mt-3 text-sm leading-relaxed text-ink/90">{question.explain}</p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {question.points.map((point) => (
              <span key={point} className="chip">
                {point}
              </span>
            ))}
          </div>

          <div className="mt-3 space-y-1 font-mono text-[11px] leading-relaxed text-ink/65">
            <p>
              考点：{TOPIC_LABELS[question.topic]} · 难度：{DIFFICULTY_LABELS[question.difficulty]} · 题型：
              {TYPE_LABELS[question.type]}
            </p>
            {question.source && <p className="break-words">来源：{question.source}</p>}
          </div>

          {question.link && (
            <Link
              to={question.link.to}
              className="riso-pill ink-press mt-4 inline-flex min-h-[44px] items-center gap-1.5 bg-mint px-4 py-2 text-xs font-semibold on-accent sm:min-h-0"
            >
              {question.link.label}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </article>
  );
}