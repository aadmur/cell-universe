import { expect, test } from '@playwright/test';

test('留存关键场景的桌面与移动端视觉取样', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.locator('canvas').first()).toBeVisible();
  await page.waitForTimeout(900);
  await page.screenshot({ path: testInfo.outputPath('home-desktop.png') });

  await page.goto('/atlas');
  await expect(page.locator('.atlas-card')).toHaveCount(22);
  await page.screenshot({ path: testInfo.outputPath('atlas-desktop.png') });

  await page.goto('/theater/chloroplast');
  await page.getByRole('button', { name: /主题：孔版纸感/ }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: testInfo.outputPath('theater-dark.png') });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForTimeout(700);
  await page.screenshot({ path: testInfo.outputPath('home-mobile.png') });
});