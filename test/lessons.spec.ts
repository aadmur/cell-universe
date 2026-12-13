import {test,expect} from '@playwright/test';
import {examMap} from '../src/content/examMap';
import {questionById} from '../src/content/quiz';
import {content} from '../src/content/original';
import {structures} from '../src/content/atlas';

test('原版结构、资料题号和站内自编题交叉索引完整',()=>{
  expect(content.organelles).toHaveLength(10);
  for(const entry of content.organelles)expect(structures.some(s=>s.id===entry.id)).toBe(true);
  const points=examMap.groups.flatMap(g=>g.rows);
  expect(points).toHaveLength(20);
  for(const row of points){
    expect(row.refs).toContain('题');
    const q=questionById(row.question)!;
    expect(row.exercise).toContain('topic='+q.topic+'&q='+q.id);
  }
});

test('考点回看和全局搜索直达指定的题目',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/processes/photosynthesis');
  const section=page.locator('#exam-map');
  await expect(section.locator('li')).toHaveCount(20);
  await section.getByRole('link',{name:'看第 4 步'}).click();
  await expect(page.locator('.process-caption h2')).toContainText('ATP');
  await section.getByRole('link',{name:'练一题'}).nth(3).click();
  await expect(page.getByText(questionById('p05')!.stem)).toBeVisible();
  await page.keyboard.press('Control+k');
  const search=page.getByRole('combobox',{name:'搜索'});
  await search.fill('r07');
  await expect(page.getByRole('option')).toHaveCount(1);
  await search.press('Enter');
  await expect(page.getByText(questionById('r07')!.stem)).toBeVisible();
});

for(const [route,width,selector] of [
  ['/processes/protein',390,'.process-caption h2'],
  ['/theater/mitochondrion?view=membrane',1440,'.theater-caption h2']
] as const){
  test('滚动分镜和手动操作可切换 '+route,async({page})=>{
    await page.setViewportSize({width,height:844});
    await page.goto(route);
    await page.getByRole('button',{name:'滚动分镜'}).click();
    const heading=page.locator(selector);
    const first=await heading.innerText();
    await page.evaluate(()=>window.scrollBy({top:innerHeight*2.3,behavior:'instant'}));
    await expect(heading).not.toHaveText(first);
    await expect(page.locator('.story-pin')).toBeInViewport();
    await expect(heading).toBeInViewport();
    await expect(page.getByRole('button',{name:'退出滚动分镜'})).toBeInViewport();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button',{name:'滚动分镜'})).toBeInViewport();
  });
}

