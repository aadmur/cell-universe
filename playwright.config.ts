import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const systemEdge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ??
  (existsSync(systemEdge) ? systemEdge : undefined);

const port = Number(process.env.PORT || '4183');
const baseURL = 'http://127.0.0.1:' + port;
export default defineConfig({
  testDir: './test',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    headless: true,
    launchOptions: {
      executablePath,
      args: ['--disable-dev-shm-usage','--enable-unsafe-swiftshader'],
    },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --strictPort --port ' + port,
    url: baseURL,
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
