import { defineConfig, devices } from '@playwright/test';

// Three kinds of end-to-end test, each a Playwright project:
//   api   what a caller of T-Flow's HTTP API sends and gets back
//   ui    what the developer does and sees in the app, in a browser
//   live  the same server with a real Claude agent: slow, costs a few cents, opt-in
//
// Every test starts a T-Flow server of its own in a git repository of its own, so tests run in
// parallel and share nothing.

const live = process.env.T_FLOW_LIVE === '1';

export default defineConfig({
  testDir: './test',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list']],
  projects: [
    { name: 'api', testDir: './test/api' },
    {
      name: 'ui',
      testDir: './test/ui',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    ...(live ? [{ name: 'live', testDir: './test/live', timeout: 600_000, workers: 2 }] : []),
  ],
});
