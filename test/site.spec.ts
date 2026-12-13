import { expect, test, type Page } from '@playwright/test';

const routes = [
  '/',
  '/atlas',
  '/scale',
  '/theater/chloroplast',
  '/theater/mitochondrion',
  '/theater/chloroplast?view=membrane',
  '/theater/mitochondrion?view=membrane',
  '/processes/photosynthesis',
  '/processes/respiration',
  '/processes/protein',
  '/processes/mitosis',
  '/processes/water',
  '/processes/plasmolysis',
  '/processes/photorespiration',
  '/processes/streaming',
  '/lab/mitosis',
  '/lab/plasmolysis',
  '/lab/pigment',
  '/lab/photosynthesis',
  '/exam',
  '/classroom',
];

async function inspectRoutes(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  const errors: string[] = [];
  const onConsole = (message: { type(): string; text(): string }) => {
    if (message.type() === 'error'||/GL_INVALID|Shader Error|3D 舞台无法初始化/.test(message.text())) errors.push(message.text());
  };
  const onPageError = (error: Error) => errors.push(error.message);
  page.on('console', onConsole);
  page.on('pageerror', onPageError);

  for (const route of routes) {
    errors.length = 0;
    await page.goto(route, { waitUntil: 'networkidle' });
    await expect(page.locator('h1').first()).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(dimensions.scroll, `${width}px ${route} 不应水平溢出`).toBeLessThanOrEqual(dimensions.client + 1);
    expect(errors, `${width}px ${route} 不应出现控制台错误`).toEqual([]);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content',/og-cell.png/);
    const ld = JSON.parse((await page.locator('#ld-json').textContent())!);
    expect(ld['@type']).toBe('LearningResource');
    expect(ld.name).toBe(await page.title());
    const text = await page.locator('body').innerText();
    expect(text, `${route} 不应显示四位年份`).not.toMatch(/(?<!\d)(?:19|20)\d{2}(?!\d)/);
  }
  page.off('console', onConsole);
  page.off('pageerror', onPageError);
}

test('1440×900 全章节无错误、无溢出、无年份', async ({ page }) => {
  await inspectRoutes(page, 1440, 900);
});

test('390×844 全章节无错误、无溢出、无年份', async ({ page }) => {
  await inspectRoutes(page, 390, 844);
});

test('375px 全章节无错误、无溢出、无年份', async ({ page }) => {
  await inspectRoutes(page, 375, 812);
});

test('Service Worker 安装后可离线打开章节', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).active));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.goto('/atlas', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('细胞');
  await context.setOffline(false);
});

test('WebGL 不可用时显示完整静态剖面与文字说明', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type.includes('webgl')) return null;
      return original.call(this, type, ...args);
    } as typeof original;
  });
  await page.goto('/atlas');
  await expect(page.getByText(/当前设备无法启用 WebGL/).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: /二十二张采集卡/ })).toBeVisible();
});

test('WebGL 上下文丢失时保留文字，恢复后继续操作原画布',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  const canvas=page.locator('.lens canvas');
  await expect(page.locator('.lens .landmark')).toHaveCount(5);
  const ext=await canvas.evaluateHandle((el:HTMLCanvasElement)=>el.getContext('webgl2')!.getExtension('WEBGL_lose_context')!);
  await ext.evaluate(e=>e.loseContext());
  await expect(page.locator('.stage-fallback')).toBeVisible();
  await expect(page.locator('.lens .cell-stage__labels')).toBeHidden();
  await page.locator('.station-track button').nth(1).click();
  await expect(page.locator('.station-story h2')).toHaveText('叶片');
  await ext.evaluate(e=>e.restoreContext());
  await expect(page.locator('.stage-fallback')).toHaveCount(0);
  await page.locator('.station-track button').nth(3).click();
  await expect(page.locator('.station-story h2')).toHaveText('单个植物细胞');
  await expect(page.locator('.lens .landmark').first()).toBeVisible();
  await canvas.press('ArrowRight');
  await expect(canvas).toBeFocused();
});
