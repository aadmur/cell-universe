import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flame,
  LineChart,
  ListChecks,
  RotateCcw,
  Target,
  Timer,
  Zap,
} from 'lucide-react';
import { Breadcrumbs } from '../components/layout/Chrome';
import { ExamDashboard } from '../components/exam/ExamDashboard';
import { ExamSummary } from '../components/exam/ExamSummary';
import { QuestionCard } from '../components/exam/QuestionCard';
import { WrongBook } from '../components/exam/WrongBook';
import {
  buildQueue,
  CURVE_COUNT,
  exactMatch,
  formatClock,
  MODE_LABELS,
  parseMode,
  parseTopic,
  QUICK_COUNT,
  sessionBestStreak,
  TIMED_COUNT,
  TIMED_SECONDS,
  TOTAL_QUESTIONS,
  type SessionResult,
} from '../components/exam/examUtils';
import { questionsByTopic, TOPIC_LABELS, TOPICS } from '../content/quiz';
import type { OptionKey, QuizQuestion, QuizTopic } from '../content/types';
import { play } from '../lib/sound';
import { useQuizStore, type QuizMode } from '../store/useQuizStore';

/** 一场练习的完整状态；queue 是快照，答题记录实时写入全局 store。 */
interface Session {
  key: string;
  mode: QuizMode;
  topic: QuizTopic | null;
  queue: QuizQuestion[];
  results: Record<string, SessionResult>;
  startedAt: number;
  deadline: number | null;
  finished: boolean;
  timedOut: boolean;
  finishedAt: number | null;
}

export default function ExamPage() {
  const [params, setParams] = useSearchParams();
  const urlMode = parseMode(params.get('mode'));
  const urlTopic = params.get('topic');
  const urlQ = params.get('q');

  const answer = useQuizStore((s) => s.answer);
  const streak = useQuizStore((s) => s.streak);
  const wrongCount = useQuizStore((s) => Object.keys(s.wrong).length);

  const [session, setSession] = useState<Session | null>(null);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'answering' | 'summary'>('answering');
  const [now, setNow] = useState(() => Date.now());
  const sessionKeyRef = useRef<string | null>(null);

  /** 开一场新练习：quick/timed 随机抽题，topic/curve/wrong 队列由数据决定。 */
  const startSession = useCallback(
    (mode: QuizMode, topic: QuizTopic | null, qid?: string | null) => {
      // 错题按到期优先排序（nextAt 越小越先复习）。
      const wrongIds = Object.values(useQuizStore.getState().wrong)
        .sort((a, b) => a.nextAt - b.nextAt)
        .map((e) => e.qid);
      const queue = buildQueue(mode, topic ?? 'photosynthesis', wrongIds);
      if (queue.length === 0) {
        setSession(null);
        setParams(mode === 'wrong' ? { mode: 'wrong' } : {}, { replace: true });
        return;
      }
      sessionKeyRef.current = `${mode}:${topic ?? ''}`;
      const startedAt = Date.now();
      const at = qid ? queue.findIndex((q) => q.id === qid) : -1;
      const first = at >= 0 ? at : 0;
      setSession({
        key: sessionKeyRef.current,
        mode,
        topic,
        queue,
        results: {},
        startedAt,
        deadline: mode === 'timed' ? startedAt + TIMED_SECONDS * 1000 : null,
        finished: false,
        timedOut: false,
        finishedAt: null,
      });
      setIndex(first);
      setPhase('answering');
      setNow(startedAt);
      const next = new URLSearchParams();
      next.set('mode', mode);
      if (topic) next.set('topic', topic);
      next.set('q', queue[first].id);
      setParams(next, { replace: true });
    },
    [setParams],
  );

  // 读取并响应 URL mode/topic：变化时开新会话；同一场内不重建，避免打断作答。
  useEffect(() => {
    if (!urlMode) {
      sessionKeyRef.current = null;
      setSession(null);
      setPhase('answering');
      return;
    }
    const topic = urlMode === 'topic' ? parseTopic(urlTopic) : null;
    const key = `${urlMode}:${topic ?? ''}`;
    if (sessionKeyRef.current === key) return;
    // 错题本默认先展示管理视图（可移除/导出/打印），带 q 时才直接进入复习。
    if (urlMode === 'wrong' && !urlQ) {
      sessionKeyRef.current = key;
      setSession(null);
      setPhase('answering');
      return;
    }
    startSession(urlMode, topic, urlQ);
  }, [urlMode, urlTopic, urlQ, startSession]);

  // 响应 URL q：支持分享 / 手动修改题目定位。
  useEffect(() => {
    if (!session || !urlQ) return;
    const i = session.queue.findIndex((q) => q.id === urlQ);
    if (i < 0) return;
    setIndex((prev) => (prev === i ? prev : i));
  }, [urlQ, session]);

  const goto = useCallback(
    (i: number) => {
      if (!session) return;
      const clamped = Math.max(0, Math.min(session.queue.length - 1, i));
      setIndex(clamped);
      setPhase('answering');
      const next = new URLSearchParams(params);
      next.set('q', session.queue[clamped].id);
      setParams(next, { replace: true });
    },
    [session, params, setParams],
  );

  /** 提交作答：判定完全匹配，写入全局记录并播放音效；已提交或已结束的场次直接忽略。 */
  const submit = useCallback(
    (question: QuizQuestion, selected: OptionKey[]) => {
      if (!session || session.finished || session.results[question.id]) return;
      const correct = exactMatch(selected, question.answer);
      // answer 内部同时处理：错题自动收录、错题复习答对升复习盒（reviewCorrect 用于错题本手动标记）。
      answer(question.id, correct, session.mode);
      play(correct ? 'good' : 'bad');
      const results: Record<string, SessionResult> = {
        ...session.results,
        [question.id]: { selected, correct },
      };
      const allDone = session.queue.every((q) => results[q.id]);
      const autoFinish = allDone && session.mode === 'timed';
      setSession({
        ...session,
        results,
        finished: session.finished || autoFinish,
        finishedAt: autoFinish ? Date.now() : session.finishedAt,
      });
      if (autoFinish) setPhase('summary');
    },
    [session, answer],
  );

  const finish = useCallback((timedOut: boolean) => {
    setSession((s) => (s && !s.finished ? { ...s, finished: true, timedOut, finishedAt: Date.now() } : s));
    setPhase('summary');
    play('step');
  }, []);

  // 限时模式：每秒刷新剩余时间，归零自动交卷。
  const timedActive = session?.mode === 'timed' && !session.finished;
  useEffect(() => {
    if (!timedActive) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [timedActive]);
  const remain =
    session?.deadline && !session.finished ? Math.max(0, Math.ceil((session.deadline - now) / 1000)) : null;
  useEffect(() => {
    if (remain === 0) finish(true);
  }, [remain, finish]);

  const restart = useCallback(() => {
    if (!session) return;
    play('step');
    startSession(session.mode, session.topic);
  }, [session, startSession]);

  const exit = useCallback(() => {
    const mode = session?.mode;
    sessionKeyRef.current = null;
    setSession(null);
    setPhase('answering');
    setParams(mode === 'wrong' ? { mode: 'wrong' } : {}, { replace: true });
  }, [session, setParams]);

  // 键盘导航：←/→ 切换题目（选项与提交的快捷键在 QuestionCard 内）。
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!session || phase !== 'answering') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goto(index + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goto(index - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [session, phase, index, goto]);

  // ---------------------------------------------------------- 考试中心（无 mode）
  if (!urlMode) {
    return (
      <main className="mx-auto max-w-[1280px] px-4 py-8 lg:px-6 lg:py-12">
        <Breadcrumbs items={[{ label: '考试实战' }]} />
        <header className="max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">宇宙五 · 考试实战</p>
          <h1 className="mt-2 font-display text-3xl font-bold leading-tight sm:text-4xl">
            考试实战题库 · {TOTAL_QUESTIONS} 题
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink/85 sm:text-base">
            覆盖光合作用、呼吸作用与综合应用三大考点，单选、多选、判断与曲线分析四种题型。
            多选题必须完全匹配才算对；答错的题自动进入错题本，按间隔重复提醒复习。
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {TOPICS.map((topic) => (
              <span key={topic} className="chip">
                {TOPIC_LABELS[topic]} {questionsByTopic(topic).length} 题
              </span>
            ))}
            <span className="chip chip--accent">曲线分析 {CURVE_COUNT} 题</span>
          </div>
        </header>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ModeCard
            to="/exam?mode=quick"
            icon={<Zap className="h-5 w-5" aria-hidden="true" />}
            title="随堂快测"
            meta={`${QUICK_COUNT} 题 · 不限时`}
            desc="随机抽 5 题，利用碎片时间快速检查掌握情况。"
          />
          <ModeCard
            to="/exam?mode=timed"
            icon={<Timer className="h-5 w-5" aria-hidden="true" />}
            title="限时挑战"
            meta={`${TIMED_COUNT} 题 · ${TIMED_SECONDS / 60} 分钟 · 连击`}
            desc="倒计时压力下连续作答，答完全部题自动交卷并结算最高连击。"
          />
          <ModeCard
            to="/exam?mode=curve"
            icon={<LineChart className="h-5 w-5" aria-hidden="true" />}
            title="曲线专项"
            meta={`${CURVE_COUNT} 题 · 图像分析`}
            desc="专攻坐标图：光补偿点、饱和点、温度与氧气浓度曲线。"
          />
          <ModeCard
            to="/exam?mode=wrong"
            icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
            title="错题本"
            meta={wrongCount > 0 ? `${wrongCount} 题待复习` : '暂无错题'}
            desc="间隔重复复习，到期优先；可导出、可打印，掌握后自动毕业。"
          />
          <section className="riso-card p-5 sm:col-span-2">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold">考点专项</h2>
              <span className="ml-auto font-mono text-[11px] text-ink/70">整组刷完一个考点</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink/80">
              选择一个考点，按题库顺序完整刷一遍，配合解析把知识漏洞一次补齐。
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {TOPICS.map((topic) => (
                <Link
                  key={topic}
                  to={`/exam?mode=topic&topic=${topic}`}
                  className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-mint px-4 py-2 text-sm font-semibold on-accent"
                >
                  {TOPIC_LABELS[topic]}
                  <span className="font-mono text-[11px] opacity-75">{questionsByTopic(topic).length} 题</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-8">
          <ExamDashboard />
        </div>
      </main>
    );
  }

  // ---------------------------------------------------------- 错题本管理视图
  if (urlMode === 'wrong' && !session) {
    return (
      <main className="mx-auto max-w-[1100px] px-4 py-8 lg:px-6 lg:py-12">
        <Breadcrumbs items={[{ label: '考试实战', to: '/exam' }, { label: '错题本' }]} />
        <header className="mb-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">宇宙五 · 考试实战</p>
          <h1 className="mt-2 font-display text-3xl font-bold">错题本</h1>
        </header>
        <WrongBook
          onPracticeAll={() => startSession('wrong', null)}
          onPracticeOne={(qid) => startSession('wrong', null, qid)}
        />
      </main>
    );
  }

  if (!session) return null;
  const current = session.queue[Math.min(index, session.queue.length - 1)];
  const answeredCount = session.queue.filter((q) => session.results[q.id]).length;
  const allAnswered = answeredCount === session.queue.length;
  const best = sessionBestStreak(session.queue, session.results);

  // ---------------------------------------------------------- 结束总结
  if (phase === 'summary') {
    const end = session.finishedAt ?? now;
    return (
      <main className="mx-auto max-w-[1100px] px-4 py-8 lg:px-6 lg:py-12">
        <Breadcrumbs
          items={[{ label: '考试实战', to: '/exam' }, { label: MODE_LABELS[session.mode] }, { label: '总结' }]}
        />
        <ExamSummary
          queue={session.queue}
          results={session.results}
          mode={session.mode}
          timedOut={session.timedOut}
          elapsed={Math.max(0, Math.round((end - session.startedAt) / 1000))}
          onRestart={restart}
          onExit={exit}
          onLocate={(i) => goto(i)}
        />
      </main>
    );
  }

  // ---------------------------------------------------------- 作答视图
  return (
    <main className="mx-auto max-w-[1280px] px-4 py-6 lg:px-6 lg:py-10">
      <Breadcrumbs
        items={[
          { label: '考试实战', to: '/exam' },
          ...(session.mode === 'wrong' ? [{ label: '错题本', to: '/exam?mode=wrong' }] : []),
          {
            label: `${MODE_LABELS[session.mode]}${session.topic ? ` · ${TOPIC_LABELS[session.topic]}` : ''}`,
          },
        ]}
      />

      <header className="flex flex-wrap items-center gap-2">
        <h1 className="font-display text-2xl font-bold">
          {MODE_LABELS[session.mode]}
          {session.topic && <span className="text-ink/75"> · {TOPIC_LABELS[session.topic]}</span>}
        </h1>
        <span className="chip">题库共 {TOTAL_QUESTIONS} 题</span>
        {session.mode === 'timed' && remain !== null && (
          <span
            className={`chip ${remain <= 60 ? 'bg-coral on-accent' : 'chip--accent'}`}
            role="timer"
            aria-label={`剩余时间 ${formatClock(remain)}`}
          >
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            剩余 {formatClock(remain)}
          </span>
        )}
        {session.mode === 'timed' && (
          <span className="chip" title="全局连续答对题数">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            连击 {streak} · 本场最高 {best}
          </span>
        )}
        <span className="chip ml-auto">
          已答 {answeredCount} / {session.queue.length}
        </span>
      </header>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          <QuestionCard
            key={current.id}
            question={current}
            number={index + 1}
            total={session.queue.length}
            result={session.results[current.id]}
            locked={session.finished}
            onSubmit={(selected) => submit(current, selected)}
            onNext={() => goto(index + 1)}
          />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => goto(index - 1)}
              disabled={index === 0}
              className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-card px-4 py-2 text-sm font-semibold"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              上一题
            </button>
            {index < session.queue.length - 1 ? (
              <button
                type="button"
                onClick={() => goto(index + 1)}
                className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-card px-4 py-2 text-sm font-semibold"
              >
                下一题
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
            {allAnswered || session.finished ? (
              <button
                type="button"
                onClick={() => finish(false)}
                className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-coral px-4 py-2 text-sm font-semibold on-accent"
              >
                <ListChecks className="h-4 w-4" aria-hidden="true" />
                查看总结
              </button>
            ) : (
              session.mode === 'timed' && (
                <button
                  type="button"
                  onClick={() => finish(false)}
                  className="riso-pill ink-press flex min-h-[44px] items-center gap-1.5 bg-butter px-4 py-2 text-sm font-semibold on-accent"
                >
                  <ListChecks className="h-4 w-4" aria-hidden="true" />
                  提前交卷
                </button>
              )
            )}
            <span className="hidden font-mono text-[11px] text-ink/60 sm:inline">←/→ 切换题目</span>
          </div>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-[76px] lg:self-start">
          <section className="riso-card p-4" aria-label="答题进度与题目导航">
            <div className="flex items-center justify-between font-mono text-[11px] text-ink/70">
              <span>进度</span>
              <span>
                {answeredCount} / {session.queue.length}
              </span>
            </div>
            <div
              className="mt-2 h-2.5 overflow-hidden rounded-full border border-ink/50 bg-paper"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={session.queue.length}
              aria-valuenow={answeredCount}
              aria-label="已作答进度"
            >
              <div
                className="h-full rounded-full bg-leaf transition-[width] duration-300"
                style={{ width: `${(answeredCount / session.queue.length) * 100}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {session.queue.map((q, i) => {
                const r = session.results[q.id];
                const cls =
                  i === index
                    ? 'bg-ink text-paper'
                    : r
                      ? r.correct
                        ? 'bg-leaf/30'
                        : 'bg-coral/35'
                      : 'bg-card hover:bg-butter/30';
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goto(i)}
                    aria-current={i === index ? 'page' : undefined}
                    aria-label={`第 ${i + 1} 题${r ? (r.correct ? '，已答对' : '，已答错') : '，未作答'}`}
                    className={`h-9 w-9 rounded-[10px] border-2 border-ink font-mono text-xs font-semibold transition-colors ${cls}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={restart}
                className="riso-pill ink-press flex min-h-[44px] flex-1 items-center justify-center gap-1.5 bg-butter px-3 py-1.5 text-xs font-semibold on-accent"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                重新开始
              </button>
              <button
                type="button"
                onClick={exit}
                className="riso-pill ink-press flex min-h-[44px] flex-1 items-center justify-center gap-1.5 bg-card px-3 py-1.5 text-xs font-semibold"
              >
                {session.mode === 'wrong' ? '返回错题本' : '退出本场'}
              </button>
            </div>
          </section>

          <section className="riso-card p-4 text-xs leading-relaxed text-ink/80">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink/70">作答说明</h2>
            <ul className="mt-2 space-y-1.5">
              <li>键盘：1–4 或 A–D 选项，Enter 提交 / 下一题，←/→ 切换。</li>
              <li>多选题必须完全匹配，多选漏选都判错。</li>
              {session.mode === 'timed' && <li>时间到自动交卷；答完全部题会立即结算。</li>}
              {session.mode === 'wrong' && <li>复习中答对会升复习盒并顺延到期；答错则回到第一盒。</li>}
              <li>答错的题自动进入错题本，可随时导出或打印。</li>
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}

function ModeCard({
  to,
  icon,
  title,
  meta,
  desc,
}: {
  to: string;
  icon: ReactNode;
  title: string;
  meta: string;
  desc: string;
}) {
  return (
    <Link to={to} className="riso-card group block p-5">
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="font-display text-xl font-bold">{title}</h2>
        <ArrowRight
          className="ml-auto h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </div>
      <p className="mt-1.5 font-mono text-[11px] text-ink/70">{meta}</p>
      <p className="mt-2 text-sm leading-relaxed text-ink/80">{desc}</p>
    </Link>
  );
}
