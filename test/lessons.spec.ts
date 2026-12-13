import {test,expect} from '@playwright/test';
import {examMap} from '../src/content/examMap';
import {questionById} from '../src/content/quiz';
import {content} from '../src/content/original';
import {structures} from '../src/content/atlas';
import {scaleItems} from '../src/content/scale';

test('小屏回顶按钮避让分子站的导航和标尺',async({page})=>{
  await page.setViewportSize({width:375,height:812});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?stop=molecule');
  await expect(page.locator('.station-story h2')).toContainText('ATP');
  const control=page.locator('.site-top button[aria-label="回到顶部"]');
  await expect(control).toBeVisible();
  await expect(page.locator('.scale-meter i')).toBeVisible();
  await control.click();
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
});

test('尺度页的每个标本都能选中，包括尺度相同的病毒与核孔',async({page})=>{
  await page.goto('/scale');
  for(const item of scaleItems){
    await page.locator('.scale-list__item').filter({has:page.getByText(item.en,{exact:true})}).click();
    await expect(page.locator('#scale-nearest-title')).toHaveText(item.name);
  }
});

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


test('两个细胞器的剖面可聚焦、复位并直接启动膜内播放', async({page})=>{
  for(const [id,subject] of [['chloroplast','基粒'],['mitochondrion','嵴']]){
    await page.goto('/theater/'+id);
    const item=page.getByRole('button',{name:'聚焦'+subject});
    await item.click();
    await expect(item).toHaveAttribute('aria-pressed','true');
    await page.getByRole('button',{name:'重置视角'}).click();
    await expect(item).toHaveAttribute('aria-pressed','false');
    await page.getByRole('button',{name:'播放膜内动画'}).click();
    await expect(page.getByRole('button',{name:'暂停膜内动画'})).toBeVisible();
    await expect(page.locator('.theater-steps button').nth(1)).toHaveAttribute('data-active','true');
    await expect(page.locator('.theater-fallback')).toHaveCount(0);
  }
});
