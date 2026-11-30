import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  globalSetup: './tests/e2e/helpers/global-setup.ts',
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  expect: { timeout: 2000, toHaveScreenshot: { maxDiffPixels: 0, threshold: 0 } },
  use: {
    baseURL: 'http://127.0.0.1:5199',
    actionTimeout: 2000,
    navigationTimeout: 2000,
    viewport: { width: 1440, height: 900 },
    locale: 'en-CA',
    timezoneId: 'America/Toronto',
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        launchOptions: { args: ['--disable-gpu', '--font-render-hinting=none'] },
      },
    },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  snapshotPathTemplate: '{testDir}/{testFileDir}/screenshots/{platform}/{projectName}/{arg}{ext}',
  reporter: [['list'], ['html', { open: 'never' }]],
  webServer: {
    command: 'bun run dev:emulators',
    url: 'http://127.0.0.1:5199',
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
    env: { VITE_E2E: 'true' },
  },
});
