import { expect, test } from '@playwright/test';
import { questionById } from '../src/content/quiz';

test('双主题、命令面板与移动抽屉均可键盘操作', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /主题：孔版纸感/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'theater');
  await page.getByRole('button', { name: /主题：微观剧场/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'riso');

  await page.keyboard.press('Control+k');
  const search = page.getByRole('combobox', { name: '搜索' });
  await expect(search).toBeFocused();
  await search.fill('ATP');
  await expect(page.getByRole('option').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(search).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: '打开章节菜单' }).click();
  await expect(page.getByRole('dialog', { name: '打开章节菜单' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: '打开章节菜单' })).toBeHidden();
});

test('图谱搜索筛选与过程步骤深链直达', async ({ page }) => {
  await page.goto('/atlas?focus=chloroplast');
  const input = page.getByPlaceholder(/检索结构/);
  await input.fill('核孔');
  await expect(page.locator('.atlas-card')).toHaveCount(2);
  await input.fill('绝不存在的结果');
  await expect(page.locator('.atlas-card')).toHaveCount(0);

  await page.goto('/processes/photosynthesis?step=6');
  await expect(page.locator('.process-caption h2')).toContainText('C₃ 的还原');
  await page.getByRole('button', { name: '下一步' }).click();
  await expect(page.locator('.process-caption h2')).toContainText('C₅ 再生');
});

test('错题自动收录并在刷新后保留', async ({ page }) => {
  await page.goto('/exam?mode=quick');
  const submit = page.getByRole('button', { name: '提交答案' });
  await expect(submit).toBeVisible();
  const qid = new URL(page.url()).searchParams.get('q');
  const question = questionById(qid ?? '');
  expect(question).toBeDefined();
  const wrongIndex = question!.options.findIndex((item) => !question!.answer.includes(item.key));
  await page.getByRole('group', { name: '选项' }).getByRole('button').nth(wrongIndex).click();
  await submit.click();
  await expect(page.getByText('再想想，这题已收入错题本')).toBeVisible();
  const saved = await page.evaluate(() => localStorage.getItem('pca-quiz'));
  expect(saved).toContain(qid);
  await page.reload();
  await page.goto('/exam?mode=wrong');
  await expect(page.getByText(question!.stem).first()).toBeVisible();
});

test('实验报告不显示日历日期，减少动态效果时冻结播放', async ({ page }) => {
  await page.goto('/lab/pigment');
  await page.getByRole('button', { name: /生成实验报告/ }).click();
  const report = page.getByRole('region', { name: '可打印实验报告' });
  await expect(report).toBeVisible();
  expect(await report.innerText()).not.toMatch(/(?<!\d)(?:19|20)\d{2}(?!\d)/);
  expect(await report.innerText()).toContain('本地实验记录');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/processes/photosynthesis');
  await expect(page.getByRole('button', { name: '播放', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: '前进一帧' }).click();
  await expect(page.locator('#process-progress')).not.toHaveValue('0');
});