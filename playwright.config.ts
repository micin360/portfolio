/**
 * Testy chování v prohlížeči proti sestavenému webu (`astro preview`).
 *   npm run build && npm run test:ui
 * V CI běží jako samostatný job (viz .github/workflows/ci.yml).
 * Lokálně se použije nainstalovaný Google Chrome (žádné stahování prohlížeče),
 * v CI Chromium z Playwrightu.
 */
import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;
const CI = !!process.env.CI;
const channel = CI ? undefined : 'chrome';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: CI,
  retries: 0,
  workers: CI ? 3 : 2,
  reporter: CI ? [['list'], ['github']] : 'list',
  timeout: 60_000,
  use: {
    baseURL: `http://127.0.0.1:${PORT}/portfolio/`,
    trace: 'off',
  },
  projects: [
    {
      // telefon s Androidem: dotyk, mobilní UA, vysoké DPR (jako OPPO Find X9 Pro)
      name: 'android',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 393, height: 852 },
        deviceScaleFactor: 3,
        channel,
      },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 }, channel },
    },
  ],
  webServer: {
    command: `npx astro preview --port ${PORT} --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}/portfolio/`,
    reuseExistingServer: !CI,
    timeout: 60_000,
  },
});
