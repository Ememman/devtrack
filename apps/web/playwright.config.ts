/**
 * Playwright E2E configuration for DevTrack Web.
 * Run with: pnpm --filter @devtrack/web dlx playwright test
 * Set PLAYWRIGHT_BASE_URL to target a running dev server or Vercel preview.
 */
export default {
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
  },
};
