import { questionById, questions, questionsByTopic, TOPICS } from '../../content/quiz';
import type { OptionKey, QuizQuestion, QuizTopic, QuizType } from '../../content/types';
import type { AnswerRecord, QuizMode } from '../../store/useQuizStore';

/** 题库总量（69 题），各模式题量与限时都从这里统一取值。 */
export const TOTAL_QUESTIONS = questions.length;
export const QUICK_COUNT = 5;
export const TIMED_COUNT = 12;
/** 限时挑战：12 题 8 分钟，平均每题 40 秒。 */
export const TIMED_SECONDS = 8 * 60;
export const CURVE_COUNT = questions.filter((q) => q.type === 'curve').length;

/** 一道题在本场练习中的作答结果。 */
export interface SessionResult {
  selected: OptionKey[];
  correct: boolean;
}

export const MODE_LABELS: Record<QuizMode, string> = {
  quick: '随堂快测',
  timed: '限时挑战',
  topic: '考点专项',
  curve: '曲线专项',
  wrong: '错题复习',
};

export const MODES: QuizMode[] = ['quick', 'timed', 'topic', 'curve', 'wrong'];

export function parseMode(raw: string | null): QuizMode | null {
  return MODES.includes(raw as QuizMode) ? (raw as QuizMode) : null;
}

export function parseTopic(raw: string | null): QuizTopic {
  return TOPICS.includes(raw as QuizTopic) ? (raw as QuizTopic) : 'photosynthesis';
}

/** Fisher–Yates 洗牌，不改动原数组。 */
export function shuffle<T>(input: readonly T[]): T[] {
  const list = [...input];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** 判定对错：多选必须完全匹配（不多选、不漏选），其余题型同为精确匹配。 */
export function exactMatch(selected: readonly OptionKey[], answer: readonly OptionKey[]): boolean {
  if (selected.length !== answer.length) return false;
  return answer.every((key) => selected.includes(key));
}

/** 各模式的出题队列；wrong 由外部按到期先后排好 id 顺序传入。 */
export function buildQueue(mode: QuizMode, topic: QuizTopic, wrongIds: string[]): QuizQuestion[] {
  switch (mode) {
    case 'quick':
      return shuffle(questions).slice(0, QUICK_COUNT);
    case 'timed':
      return shuffle(questions).slice(0, TIMED_COUNT);
    case 'topic':
      return questionsByTopic(topic);
    case 'curve':
      return questions.filter((q) => q.type === 'curve');
    case 'wrong':
      return wrongIds
        .map((id) => questionById(id))
        .filter((q): q is QuizQuestion => Boolean(q));
  }
}

/** 本场答题的最高连击（按队列顺序，未答的题不打断也不计数）。 */
export function sessionBestStreak(
  queue: readonly QuizQuestion[],
  results: Record<string, { correct: boolean }>,
): number {
  let best = 0;
  let current = 0;
  for (const q of queue) {
    const r = results[q.id];
    if (!r) continue;
    if (r.correct) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
  }
  return best;
}

/** 倒计时读数 mm:ss。 */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** 历史记录时间：只写月日与时分，不出现年份。 */
export function formatWhen(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 错题到期的通俗读数。 */
export function formatDue(nextAt: number, now: number): string {
  if (nextAt <= now) return '已到期，现在复习正好';
  const minutes = Math.round((nextAt - now) / 60000);
  if (minutes < 60) return `${Math.max(1, minutes)} 分钟后到期`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} 小时后到期`;
  return `${Math.round(hours / 24)} 天后到期`;
}

export interface CountStat {
  total: number;
  correct: number;
}

export interface HistorySummary {
  total: number;
  correct: number;
  /** 0–100；没有记录时为 null。 */
  rate: number | null;
  byTopic: Record<QuizTopic, CountStat>;
  byType: Record<QuizType, CountStat>;
  /** 最近 30 次作答按每 5 次一桶的正确率趋势（0–100）。 */
  trend: Array<{ label: string; value: number }>;
  /** 有作答记录且正确率最低的考点。 */
  weakest: QuizTopic | null;
}

const emptyStat = (): CountStat => ({ total: 0, correct: 0 });
export const percent = (stat: CountStat): number | null =>
  stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : null;

export function summarizeHistory(history: readonly AnswerRecord[]): HistorySummary {
  const byTopic: Record<QuizTopic, CountStat> = {
    photosynthesis: emptyStat(),
    respiration: emptyStat(),
    integrated: emptyStat(),
  };
  const byType: Record<QuizType, CountStat> = {
    single: emptyStat(),
    multiple: emptyStat(),
    judge: emptyStat(),
    curve: emptyStat(),
  };
  let correct = 0;
  for (const record of history) {
    if (record.correct) correct += 1;
    const q = questionById(record.qid);
    if (!q) continue;
    byTopic[q.topic].total += 1;
    byType[q.type].total += 1;
    if (record.correct) {
      byTopic[q.topic].correct += 1;
      byType[q.type].correct += 1;
    }
  }

  const recent = history.slice(-30);
  const trend: Array<{ label: string; value: number }> = [];
  for (let start = 0; start < recent.length; start += 5) {
    const bucket = recent.slice(start, start + 5);
    const hit = bucket.filter((r) => r.correct).length;
    trend.push({
      label: `${start + 1}–${start + bucket.length}`,
      value: Math.round((hit / bucket.length) * 100),
    });
  }

  let weakest: QuizTopic | null = null;
  let weakestRate = 101;
  for (const topic of TOPICS) {
    const rate = percent(byTopic[topic]);
    if (rate !== null && rate < weakestRate) {
      weakest = topic;
      weakestRate = rate;
    }
  }

  return {
    total: history.length,
    correct,
    rate: history.length > 0 ? Math.round((correct / history.length) * 100) : null,
    byTopic,
    byType,
    trend,
    weakest,
  };
}

/** 各考点的默认站内回看入口（题目自带 link 时优先用题目的）。 */
export const TOPIC_LINKS: Record<QuizTopic, { label: string; to: string }> = {
  photosynthesis: { label: '去看：光合作用过程剧场', to: '/processes/photosynthesis' },
  respiration: { label: '去看：呼吸作用过程剧场', to: '/processes/respiration' },
  integrated: { label: '去做：探究光合强度实验', to: '/lab/photosynthesis' },
};