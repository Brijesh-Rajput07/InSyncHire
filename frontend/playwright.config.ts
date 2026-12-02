import { defineConfig } from '@playwright/test';

const MULTI_VIEWPORT_SPECS = [
  '**/header-f2-1.spec.ts',
  '**/app-shell.spec.ts',
  '**/theme-sync.spec.ts',
  '**/evidence-capture.spec.ts',
  '**/content-budget.spec.ts',
  '**/hero-stability.spec.ts',
  '**/scroll-to-top.spec.ts',
  '**/brand.spec.ts',
  '**/logo-source.spec.ts',
];

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: process.env['CI'] ? 1 : 2,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'on-first-retry',
    screenshot: 'on',
  },
  projects: [
    {
      name: 'Desktop Standard (1024px)',
      use: {
        viewport: { width: 1024, height: 768 },
      },
    },
    {
      name: 'Mobile Phone (375px)',
      use: {
        viewport: { width: 375, height: 667 },
        hasTouch: true,
      },
      testIgnore: MULTI_VIEWPORT_SPECS,
    },
    {
      name: 'Tablet (768px)',
      use: {
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
      },
      testIgnore: MULTI_VIEWPORT_SPECS,
    },
    {
      name: 'Desktop Widescreen (1440px)',
      use: {
        viewport: { width: 1440, height: 900 },
      },
      testIgnore: MULTI_VIEWPORT_SPECS,
    },
    {
      name: 'Desktop Ultrawide (2560px)',
      use: {
        viewport: { width: 2560, height: 1440 },
      },
      testIgnore: MULTI_VIEWPORT_SPECS,
    },
  ],
  webServer: {
    command: 'npm run start',
    url: 'http://localhost:4200',
    reuseExistingServer: true,
    timeout: 120000,
  },
});
