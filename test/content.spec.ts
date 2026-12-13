import { expect, test } from '@playwright/test';
import { structures } from '../src/content/atlas';
import { learningPaths } from '../src/content/classroom';
import { compareRows } from '../src/content/compare';
import { glossary } from '../src/content/glossary';
import { labs } from '../src/content/labs';
import { processes } from '../src/content/processes';
import { questions } from '../src/content/quiz';
import { scaleAxis, scaleItems } from '../src/content/scale';
import { endosymbiosis, theaters } from '../src/content/theaters';
import { ratioLabel } from '../src/components/ScaleBar';
import { journey, specimenNm, stopDepth } from '../src/content/journey';

test('缩放的特征尺寸单调连续且精确经过七个标本的参考值',()=>{
  for(const stop of journey.stops){
    const d=stopDepth(stop);
    expect(specimenNm(d)/stop.sizeNm).toBeCloseTo(1,8);
    expect(specimenNm(d-1e-5)).toBeGreaterThan(specimenNm(d));
    expect(specimenNm(d+1e-5)).toBeLessThan(specimenNm(d));
  }
});

test('内容规模、唯一性与教学映射完整', () => {
  expect(structures).toHaveLength(22);
  expect(new Set(structures.map((item) => item.id)).size).toBe(22);
  expect(structures.every((item) => item.exam.length > 0 && item.simplify.length > 0)).toBe(true);
  expect(processes).toHaveLength(8);
  expect(processes.find((item) => item.meta.id === 'photosynthesis')?.steps).toHaveLength(7);
  expect(processes.find((item) => item.meta.id === 'protein')?.steps).toHaveLength(5);
  expect(labs).toHaveLength(4);
  expect(questions.length).toBeGreaterThanOrEqual(60);
  expect(new Set(questions.map((item) => item.id)).size).toBe(questions.length);
  expect(questions.filter((item) => item.chart).length).toBeGreaterThanOrEqual(12);
  expect(glossary.length).toBeGreaterThanOrEqual(170);
  expect(compareRows.length).toBeGreaterThanOrEqual(13);
  expect(theaters.every((item) => item.membraneSteps.length >= 5)).toBe(true);
  expect(endosymbiosis.scenes).toHaveLength(5);
});

test('所有题目答案合法且解析、考点、难度齐全', () => {
  for (const question of questions) {
    const keys = question.options.map((item) => item.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(question.answer.length).toBeGreaterThan(0);
    expect(question.answer.every((key) => keys.includes(key))).toBe(true);
    expect(question.explain.length).toBeGreaterThan(10);
    expect(question.points.length).toBeGreaterThan(0);
    expect([1, 2, 3]).toContain(question.difficulty);
    if (question.type === 'single' || question.type === 'judge') expect(question.answer).toHaveLength(1);
    if (question.type === 'judge') expect(keys).toEqual(['A', 'B']);
  }
});

test('尺度轴严格十倍增长，学习路径时间求和一致', () => {
  expect(scaleItems).toHaveLength(21);
  for (let index = 1; index < scaleAxis.length; index += 1) {
    expect(scaleAxis[index].nm / scaleAxis[index - 1].nm).toBe(10);
  }
  for (const path of learningPaths) {
    if (path.minutes > 0) {
      expect(path.stops.reduce((sum, stop) => sum + stop.minutes, 0)).toBe(path.minutes);
    }
  }
});

test('结构比例尺覆盖整细胞、液泡、细胞器与异常输入', () => {
  expect(ratioLabel(40_000)).toContain('1/1');
  expect(ratioLabel(30_000)).toContain('0.75');
  expect(ratioLabel(5_000)).toContain('0.13');
  expect(ratioLabel(100_000)).toContain('2.5 倍');
  expect(ratioLabel(0)).toContain('—');
});

test('结构化科普文案不含四位年份', () => {
  const textOnly = (value: unknown): string[] => {
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(textOnly);
    if (value && typeof value === 'object') return Object.values(value).flatMap(textOnly);
    return [];
  };
  const corpus = textOnly({ structures, learningPaths, compareRows, glossary, labs, processes, questions }).join('\n');
  expect(corpus).not.toMatch(/(?<!\d)(?:19|20)\d{2}(?!\d)/);
});
