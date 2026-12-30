import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  __resetApiWarmupForTests,
  apiRequest,
  isPingResponseReady,
  subscribeApiWakingState,
  waitForApiReady,
} from './api-client';

describe('Silent Render cold-start wake-up (api-client)', () => {
  beforeEach(() => {
    __resetApiWarmupForTests();
    vi.stubGlobal('window', globalThis);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('rejects Render HTML waking splash pages and accepts NestJS JSON ping', async () => {
    const renderSplash = new Response(
      '<html><body>SERVICE WAKING UP ... WELCOME TO RENDER</body></html>',
      {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      },
    );
    expect(await isPingResponseReady(renderSplash)).toBe(false);

    const nestPing = new Response(
      JSON.stringify({ success: true, data: { ok: true, timestamp: '2026-12-30T00:00:00Z' } }),
      {
        status: 200,
        headers: { 'content-type': 'application/json' },
      },
    );
    expect(await isPingResponseReady(nestPing)).toBe(true);
  });

  it('polls /health/ping silently until Render finishes booting without emitting any waking banner state', async () => {
    const wakingEvents: boolean[] = [];
    const unsubscribe = subscribeApiWakingState((s) => wakingEvents.push(s.waking));

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response('<html>SERVICE WAKING UP</html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
      )
      .mockResolvedValueOnce(
        new Response('Service Unavailable', {
          status: 503,
          headers: { 'content-type': 'text/plain' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { ok: true } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const ready = await waitForApiReady({ maxWaitMs: 5_000, pollDelayMs: 10 });
    unsubscribe();

    expect(ready).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(wakingEvents.every((w) => w === false)).toBe(true);
  });

  it('waits for API readiness before sending POST when waitForWake is true', async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn(async (url: string) => {
      calls.push(url);
      if (url.endsWith('/health/ping')) {
        return new Response(JSON.stringify({ data: { ok: true } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ data: { loggedIn: true } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiRequest<{ loggedIn: boolean }>('/auth/login', {
      method: 'POST',
      body: { email: 'dev@test.local', password: 'secret' },
      skipAuth: true,
      waitForWake: true,
    });

    expect(result).toEqual({ loggedIn: true });
    expect(calls).toEqual(['/api/v1/health/ping', '/api/v1/auth/login']);
  });
});
