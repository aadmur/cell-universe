import type { Difficulty, QuizQuestion, QuizTopic, QuizType } from '../types';
import { photosynthesisQuestions } from './photosynthesis';
import { respirationQuestions } from './respiration';
import { integratedQuestions } from './integrated';

/** 宇宙五：考试实战题库。全部题目与解析都在 src/content/quiz/ 下，按考点分文件。 */
export const questions: QuizQuestion[] = [
  ...photosynthesisQuestions,
  ...respirationQuestions,
  ...integratedQuestions,
];

export const questionById = (id: string): QuizQuestion | undefined =>
  questions.find((q) => q.id === id);

export const TOPIC_LABELS: Record<QuizTopic, string> = {
  photosynthesis: '光合作用',
  respiration: '呼吸作用',
  integrated: '光合与呼吸综合',
};

export const TOPICS: QuizTopic[] = ['photosynthesis', 'respiration', 'integrated'];

export const TYPE_LABELS: Record<QuizType, string> = {
  single: '单选题',
  multiple: '多选题',
  judge: '判断题',
  curve: '曲线分析题',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  1: '基础',
  2: '进阶',
  3: '挑战',
};

export const questionsByTopic = (topic: QuizTopic): QuizQuestion[] =>
  questions.filter((q) => q.topic === topic);
