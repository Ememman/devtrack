import { describe, expect, it, vi } from 'vitest';
import {
  extractCoAuthors,
  GitHubRateLimitError,
  githubRequestWithRetry,
  GitHubTokenInvalidError,
  isBotAuthor,
} from './github-client.util';
import { SyncLockService } from './sync-lock.service';

function mockResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): Response {
  const hdrs = new Headers(headers);
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: hdrs,
    json: async () => body,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  } as unknown as Response;
}

describe('GitHub resilience client (rate limits, ETag, retries, edge cases)', () => {
  const noSleep = async () => {};

  it('returns notModified on 304 ETag cache hit without re-parsing payload', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      mockResponse(304, '', { etag: 'W/"abc123"', 'x-ratelimit-remaining': '4990' }),
    );
    const res = await githubRequestWithRetry('/user/repos', {
      accessToken: 'tok',
      etag: 'W/"abc123"',
      fetchImpl: fetchImpl as unknown as typeof fetch,
      sleep: noSleep,
    });
    expect(res.notModified).toBe(true);
    expect(res.data).toBeNull();
    expect(res.etag).toBe('W/"abc123"');
  });

  it('throws GitHubTokenInvalidError on 401 so caller marks account needsReauth', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(mockResponse(401, { message: 'Bad credentials' }));
    await expect(
      githubRequestWithRetry('/user', {
        accessToken: 'expired-tok',
        fetchImpl: fetchImpl as unknown as typeof fetch,
        sleep: noSleep,
      }),
    ).rejects.toBeInstanceOf(GitHubTokenInvalidError);
  });

  it('throws primary GitHubRateLimitError on 403 with x-ratelimit-remaining: 0', async () => {
    const resetEpoch = Math.floor(Date.now() / 1000) + 120;
    const fetchImpl = vi.fn().mockResolvedValue(
      mockResponse(403, { message: 'API rate limit exceeded' }, {
        'x-ratelimit-remaining': '0',
        'x-ratelimit-reset': String(resetEpoch),
      }),
    );
    await expect(
      githubRequestWithRetry('/user/repos', {
        accessToken: 'tok',
        fetchImpl: fetchImpl as unknown as typeof fetch,
        sleep: noSleep,
      }),
    ).rejects.toThrow(GitHubRateLimitError);
  });

  it('retries 429 / secondary rate limit honoring Retry-After and succeeds on recovery', async () => {
    const sleepSpy = vi.fn().mockResolvedValue(undefined);
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        mockResponse(429, { message: 'You have exceeded a secondary rate limit' }, { 'retry-after': '2' }),
      )
      .mockResolvedValueOnce(mockResponse(200, [{ id: 1, name: 'devtrack' }]));

    const res = await githubRequestWithRetry<Array<{ id: number }>>('/user/repos', {
      accessToken: 'tok',
      fetchImpl: fetchImpl as unknown as typeof fetch,
      sleep: sleepSpy,
    });

    expect(res.data).toEqual([{ id: 1, name: 'devtrack' }]);
    expect(sleepSpy).toHaveBeenCalledWith(2000);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('enforces per-user request budget per sync run', async () => {
    const budget = { used: 2, max: 2 };
    await expect(
      githubRequestWithRetry('/user/repos', {
        accessToken: 'tok',
        budget,
        fetchImpl: vi.fn() as unknown as typeof fetch,
        sleep: noSleep,
      }),
    ).rejects.toThrow(/budget/i);
  });

  it('identifies bot authors and parses Co-authored-by trailers', () => {
    expect(isBotAuthor('dependabot[bot]', 'dependabot[bot]')).toBe(true);
    expect(isBotAuthor('renovate[bot]', null)).toBe(true);
    expect(isBotAuthor('Ememman', 'James Mendoza')).toBe(false);

    const coAuthors = extractCoAuthors(
      'feat: ship sync\n\nCo-authored-by: Alice Dev <alice@example.com>\nCo-authored-by: Bob <BOB@example.com>',
    );
    expect(coAuthors).toEqual([
      { name: 'Alice Dev', email: 'alice@example.com' },
      { name: 'Bob', email: 'bob@example.com' },
    ]);
  });

  it('renews SyncLock lease for long-running backfills', async () => {
    const lockModel = {
      updateOne: vi.fn().mockReturnValue({ exec: async () => ({ modifiedCount: 1 }) }),
    };
    const lock = new SyncLockService(lockModel as never);
    const renewed = await lock.renewLease('github:sync:user1', 'owner-1', 600_000);
    expect(renewed).toBe(true);
    expect(lockModel.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({
        lockKey: 'github:sync:user1',
        ownerId: 'owner-1',
        expiresAt: expect.objectContaining({ $gt: expect.any(Date) }),
      }),
      expect.objectContaining({ $set: expect.objectContaining({ expiresAt: expect.any(Date) }) }),
    );
  });
});
