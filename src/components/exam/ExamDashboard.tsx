import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Check, Flame, Target, X } from 'lucide-react';
import { questionById, TOPIC_LABELS, TYPE_LABELS } from '../../content/quiz';
import type { QuizType } from '../../content/types';
import { useQuizStore } from '../../store/useQuizStore';
import { percent, summarizeHistory, TOPIC_LINKS } from './examUtils';
import { RadarChart } from './RadarChart';
import { TrendChart } from './TrendChart';

const TYPE_ORDER: QuizType[] = ['single', 'multiple', 'judge', 'curve'];

/** 学习数据面板：历史统计、知识点雷达、正确率趋势与薄弱考点推荐。 */
export function ExamDashboard() {
  const history = useQuizStore((s) => s.history);
  const bestStreak = useQuizStore((s) => s.bestStreak);
  const wrongCount = useQuizStore((s) => Object.keys(s.wrong).length);
  const stats = useMemo(() => summarizeHistory(history), [history]);

  const weakest = stats.weakest;
  // 优先推荐最近一道错题自带的剧场 / 实验入口。
  const weakestLink = useMemo(() => {
    if (!weakest) return null;
    for (let i = history.length - 1; i >= 0; i -= 1) {
      const q = questionById(history[i].qid);
      if (q && q.topic === weakest && q.link && !history[i].correct) return q.link;
    }
    return weakest ? TOPIC_LINKS[weakest] : null;
  }, [history, weakest]);

  if (stats.total === 0) {
    return (
      <section className="riso-card p-5 sm:p-6" aria-label="学习数据面板">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold">
          <BarChart3 className="h-5 w-5" aria-hidden="true" />
          学习数据面板
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink/80">
          还没有作答记录。完成一场快测后，这里会出现各考点正确率雷达图、最近正确率趋势、
          题型统计与薄弱考点推荐，答错的题会自动进入错题本。
        </p>
      </section>
    );
  }

  const cards = [
    { label: '累计作答', value: `${stats.total} 次` },
    { label: '总正确率', value: stats.rate === null ? '—' : `${stats.rate}%` },
    { label: '最佳连击', value: `${bestStreak} 连` },
    { label: '错题本', value: `${wrongCount} 题` },
  ];

  return (
    <section aria-label="学习数据面板" className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="riso-card px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/70">{card.label}</p>
            <p className="mt-1 font-display text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="riso-card p-4 sm:p-5">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold">
            <Target className="h-4.5 w-4.5" aria-hidden="true" />
            知识点雷达
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-ink/75">三大考点与曲线分析的正确率；越靠外掌握越好。</p>
          <div className="mt-2">
            <RadarChart
              data={[
                { label: '光合作用', rate: percent(stats.byTopic.photosynthesis), total: stats.byTopic.photosynthesis.total },
                { label: '呼吸作用', rate: percent(stats.byTopic.respiration), total: stats.byTopic.respiration.total },
                { label: '综合应用', rate: percent(stats.byTopic.integrated), total: stats.byTopic.integrated.total },
                { label: '曲线分析', rate: percent(stats.byType.curve), total: stats.byType.curve.total },
              ]}
            />
          </div>
        </div>

        <div className="riso-card p-4 sm:p-5">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold">
            <BarChart3 className="h-4.5 w-4.5" aria-hidden="true" />
            正确率趋势
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-ink/75">
            最近 {Math.min(30, stats.total)} 次作答，每 5 次计一次正确率；横轴为作答序号段。
          </p>
          <div className="mt-3">
            <TrendChart points={stats.trend} />
          </div>
          <p className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-ink/70">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            当前累计答对 {stats.correct} 次，历史最佳连击 {bestStreak} 连。
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="riso-card p-4 sm:p-5">
          <h3 className="font-display text-lg font-bold">题型历史统计</h3>
          <ul className="mt-3 space-y-2">
            {TYPE_ORDER.map((type) => {
              const stat = stats.byType[type];
              const rate = percent(stat);
              return (
                <li key={type} className="flex items-center gap-3 text-sm">
                  <span className="w-20 shrink-0 font-mono text-xs">{TYPE_LABELS[type]}</span>
                  <div className="h-3 min-w-0 flex-1 overflow-hidden rounded-full border border-ink/40 bg-paper">
                    <div
                      className="h-full rounded-full bg-leaf"
                      style={{ width: `${rate ?? 0}%` }}
                      aria-hidden="true"
                    />
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-ink/75">
                    {stat.total === 0 ? '未作答' : `${rate}%（${stat.correct}/${stat.total}）`}
                  </span>
                </li>
              );
            })}
          </ul>

          {weakest && (
            <div className="mt-4 rounded-[12px] border-2 border-coral/70 bg-coral/10 p-3.5">
              <p className="text-sm font-semibold">
                薄弱考点：{TOPIC_LABELS[weakest]}
                <span className="ml-1.5 font-mono text-xs font-normal text-ink/75">
                  正确率 {percent(stats.byTopic[weakest])}%
                </span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink/80">
                建议先回看对应剧场或实验，再做一组专项练习巩固。
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Link
                  to={`/exam?mode=topic&topic=${weakest}`}
                  className="riso-pill ink-press inline-flex min-h-[44px] items-center gap-1.5 bg-coral px-3.5 py-1.5 text-xs font-semibold on-accent sm:min-h-0"
                >
                  练{TOPIC_LABELS[weakest]}专项
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                {weakestLink && (
                  <Link
                    to={weakestLink.to}
                    className="riso-pill ink-press inline-flex min-h-[44px] items-center gap-1.5 bg-mint px-3.5 py-1.5 text-xs font-semibold on-accent sm:min-h-0"
                  >
                    {weakestLink.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="riso-card p-4 sm:p-5">
          <h3 className="font-display text-lg font-bold">最近作答</h3>
          <ol className="mt-3 space-y-1.5">
            {history.slice(-8).reverse().map((record, i) => {
              const q = questionById(record.qid);
              return (
                <li key={`${record.at}-${i}`} className="flex items-center gap-2.5 text-sm">
                  {record.correct ? (
                    <Check className="h-4 w-4 shrink-0 text-leaf" aria-label="答对" />
                  ) : (
                    <X className="h-4 w-4 shrink-0 text-coral" aria-label="答错" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{q ? q.stem : record.qid}</span>
                  <span className="shrink-0 font-mono text-[10px] text-ink/60">{TOPIC_LABELS[q?.topic ?? 'integrated']}</span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 font-mono text-[11px] leading-relaxed text-ink/65">
            数据保存在本机浏览器，可在“教室与工具”中导出全部学习数据。
          </p>
        </div>
      </div>
    </section>
  );
}