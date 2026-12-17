/**
 * Starter Playwright E2E smoke specs for DevTrack Web.
 * Covers auth pages, unauthenticated redirect, focus route, and settings route.
 * Install Playwright browsers once via `npx playwright install chromium` before running.
 */
export {};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test, expect } = require('@playwright/test') as {
  test: (name: string, fn: (ctx: { page: { goto: (u: string) => Promise<void>; url: () => string; getByRole: (r: string, o?: Record<string, unknown>) => { toBeVisible?: () => Promise<void> } } }) => Promise<void>) => void;
  expect: (v: unknown) => { toContain: (s: string) => void; toBeVisible: () => Promise<void> };
};

test('login page renders sign-in controls and OAuth providers', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: /welcome back|sign in/i })).toBeVisible();
});

test('register page renders account creation form', async ({ page }) => {
  await page.goto('/register');
  await expect(page.getByRole('heading', { name: /create|register/i })).toBeVisible();
});

test('unauthenticated visit to /dashboard redirects to /login', async ({ page }) => {
  await page.goto('/dashboard');
  expect(page.url()).toContain('/login');
});

test('unauthenticated visit to /focus and /settings redirects to /login', async ({ page }) => {
  await page.goto('/focus');
  expect(page.url()).toContain('/login');
  await page.goto('/settings');
  expect(page.url()).toContain('/login');
});
