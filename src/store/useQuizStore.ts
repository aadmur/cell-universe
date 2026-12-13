import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type QuizMode = 'quick' | 'timed' | 'topic' | 'curve' | 'wrong';

export interface AnswerRecord {
  qid: string;
  correct: boolean;
  mode: QuizMode;
  at: number;
}

export interface WrongEntry {
  qid: string;
  wrongCount: number;
  /** 间隔重复的盒子编号，越高说明掌握得越牢。 */
  box: number;
  lastAt: number;
  nextAt: number;
}

interface QuizState {
  history: AnswerRecord[];
  wrong: Record<string, WrongEntry>;
  bestStreak: number;
  streak: number;
  answer: (qid: string, correct: boolean, mode: QuizMode) => void;
  /** 错题复习时答对：升一个盒子，到期时间顺延。 */
  reviewCorrect: (qid: string) => void;
  removeWrong: (qid: string) => void;
  reset: () => void;
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** 间隔重复：盒子 0–5 对应的复习间隔。 */
export const REVIEW_INTERVALS = [10 * MINUTE, HOUR, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
const MAX_BOX = REVIEW_INTERVALS.length - 1;
const HISTORY_LIMIT = 3000;

export const useQuizStore = create<QuizState>()(
  persist(
    (set) => ({
      history: [],
      wrong: {},
      bestStreak: 0,
      streak: 0,

      answer: (qid, correct, mode) =>
        set((s) => {
          const now = Date.now();
          const history = [...s.history, { qid, correct, mode, at: now }].slice(-HISTORY_LIMIT);
          const streak = correct ? s.streak + 1 : 0;
          const wrong = { ...s.wrong };
          if (!correct) {
            const prev = wrong[qid];
            wrong[qid] = {
              qid,
              wrongCount: (prev?.wrongCount ?? 0) + 1,
              box: 0,
              lastAt: now,
              nextAt: now + REVIEW_INTERVALS[0],
            };
          } else if (mode === 'wrong' && wrong[qid]) {
            // 在错题本里答对：升一个盒子；超过最高盒子就毕业。
            const box = wrong[qid].box + 1;
            if (box > MAX_BOX) delete wrong[qid];
            else wrong[qid] = { ...wrong[qid], box, lastAt: now, nextAt: now + REVIEW_INTERVALS[box] };
          }
          return { history, wrong, streak, bestStreak: Math.max(s.bestStreak, streak) };
        }),

      reviewCorrect: (qid) =>
        set((s) => {
          const entry = s.wrong[qid];
          if (!entry) return s;
          const wrong = { ...s.wrong };
          const box = entry.box + 1;
          if (box > MAX_BOX) delete wrong[qid];
          else wrong[qid] = { ...entry, box, lastAt: Date.now(), nextAt: Date.now() + REVIEW_INTERVALS[box] };
          return { wrong };
        }),

      removeWrong: (qid) =>
        set((s) => {
          const wrong = { ...s.wrong };
          delete wrong[qid];
          return { wrong };
        }),

      reset: () => set({ history: [], wrong: {}, bestStreak: 0, streak: 0 }),
    }),
    {
      name: 'pca-quiz',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

/** 现在该复习的错题（到期时间已到），按到期先后排序。 */
export function dueWrongEntries(state: Pick<QuizState, 'wrong'>, now = Date.now()): WrongEntry[] {
  return Object.values(state.wrong)
    .filter((w) => w.nextAt <= now)
    .sort((a, b) => a.nextAt - b.nextAt);
}
