import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('当前三维视角可导出 2400×3200 PNG 海报', async ({ page }) => {
  await page.goto('/');
  const posterButton = page.getByRole('button', { name: '导出海报' });
  await expect(posterButton).toBeVisible();
  const downloading = page.waitForEvent('download', { timeout: 30_000 });
  await posterButton.click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  const path = await download.path();
  expect(path).toBeTruthy();
  const data = await readFile(path!);
  expect(data.toString('ascii', 1, 4)).toBe('PNG');
  expect(data.readUInt32BE(16)).toBe(2400);
  expect(data.readUInt32BE(20)).toBe(3200);
});