export {};
const { test, expect } = require('@playwright/test') as {
  test: {
    (name: string, fn: (ctx: { page: Record<string, (...args: unknown[]) => unknown> }) => Promise<void>): void;
    skip: (cond: boolean, reason: string) => void;
  };
  expect: (v: unknown) => { toContain: (s: string) => void; toBeVisible: () => Promise<void> };
};

test('full lifecycle journey (opt-in via E2E_RUN_FULL=1)', async ({ page }) => {
  test.skip(process.env.E2E_RUN_FULL !== '1', 'Set E2E_RUN_FULL=1 against a live API+DB to run full lifecycle E2E');

  const suffix = Date.now().toString(36);
  const email = `e2e.${suffix}@example.com`;
  const username = `e2e_${suffix}`;
  const password = `DevTrack!${suffix}99`;

  await (page.goto as (u: string) => Promise<void>)('/register');
  await (page.fill as (s: string, v: string) => Promise<void>)('#name', 'E2E Tester');
  await (page.fill as (s: string, v: string) => Promise<void>)('#username', username);
  await (page.fill as (s: string, v: string) => Promise<void>)('#email', email);
  await (page.fill as (s: string, v: string) => Promise<void>)('#password', password);
  await (page.fill as (s: string, v: string) => Promise<void>)('#confirmPassword', password);
  await (page.click as (s: string) => Promise<void>)('button[type="submit"]');

  await (page.waitForURL as (u: RegExp) => Promise<void>)(/\/dashboard/);

  await (page.goto as (u: string) => Promise<void>)('/settings');
  expect((page.url as () => string)()).toContain('/settings');

  await (page.goto as (u: string) => Promise<void>)('/activity');
  expect((page.url as () => string)()).toContain('/activity');

  await (page.goto as (u: string) => Promise<void>)('/privacy');
  expect((page.url as () => string)()).toContain('/privacy');
});
