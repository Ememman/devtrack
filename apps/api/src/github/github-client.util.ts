export class GitHubTokenInvalidError extends Error {
  constructor(message = 'GitHub access token is invalid, expired, or revoked') {
    super(message);
    this.name = 'GitHubTokenInvalidError';
  }
}

export class GitHubRateLimitError extends Error {
  constructor(
    message: string,
    public readonly retryAfterMs: number,
    public readonly kind: 'primary' | 'secondary' | 'budget',
  ) {
    super(message);
    this.name = 'GitHubRateLimitError';
  }
}

export interface GitHubRequestBudget {
  used: number;
  max: number;
}

export interface GitHubRequestOptions {
  accessToken: string;
  etag?: string | null;
  maxRetries?: number;
  budget?: GitHubRequestBudget;
  sleep?: (ms: number) => Promise<void>;
  fetchImpl?: typeof fetch;
}

export interface GitHubRequestResult<T> {
  notModified: boolean;
  data: T | null;
  etag: string | null;
  rateLimitRemaining: number | null;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const trimmed = headerValue.trim();
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000;
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    return Math.max(0, dateMs - Date.now());
  }
  return null;
}

export function computeJitteredBackoffMs(attempt: number, baseMs = 500, capMs = 15_000): number {
  const exp = Math.min(capMs, baseMs * Math.pow(2, Math.max(0, attempt)));
  const jitter = 0.75 + Math.random() * 0.5;
  return Math.round(exp * jitter);
}

/**
 * Resilient GitHub REST request helper handling:
 * - Per-user request budget
 * - Conditional ETag (`If-None-Match` -> `304 Not Modified`)
 * - 401 token invalid/revoked detection (`GitHubTokenInvalidError`)
 * - Primary rate limits (`403` + `x-ratelimit-remaining: 0`)
 * - Secondary rate limits (`403` + `Retry-After` or secondary message) & `429`
 * - Transient 502/503/504 retries with capped jittered backoff
 */
export async function githubRequestWithRetry<T>(
  path: string,
  options: GitHubRequestOptions,
): Promise<GitHubRequestResult<T>> {
  const maxRetries = options.maxRetries ?? 2;
  const sleep = options.sleep ?? defaultSleep;
  const fetchImpl = options.fetchImpl ?? fetch;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (options.budget) {
      if (options.budget.used >= options.budget.max) {
        throw new GitHubRateLimitError(
          `Per-user GitHub sync budget (${options.budget.max} requests) reached for this run.`,
          60_000,
          'budget',
        );
      }
      options.budget.used += 1;
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${options.accessToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'DevTrack-App',
    };
    if (options.etag) {
      headers['If-None-Match'] = options.etag;
    }

    const res = await fetchImpl(`https://api.github.com${path}`, { headers });
    const etag = res.headers.get('etag');
    const remRaw = res.headers.get('x-ratelimit-remaining');
    const rateLimitRemaining = remRaw !== null ? Number(remRaw) : null;

    if (res.status === 304) {
      return { notModified: true, data: null, etag: etag ?? options.etag ?? null, rateLimitRemaining };
    }

    if (res.status === 401) {
      throw new GitHubTokenInvalidError(
        'GitHub access token is invalid or expired. Please reconnect your GitHub account in Settings → GitHub.',
      );
    }

    // Primary rate limit (quota = 0)
    if (res.status === 403 && remRaw === '0') {
      const resetEpoch = Number(res.headers.get('x-ratelimit-reset') ?? '0');
      const waitMs = Math.max(1000, resetEpoch * 1000 - Date.now());
      throw new GitHubRateLimitError(
        `GitHub API primary rate limit reached. Resets at ${new Date(resetEpoch * 1000).toISOString()}`,
        waitMs,
        'primary',
      );
    }

    // Secondary rate limit (429 or 403 with Retry-After / secondary message)
    if (res.status === 429 || res.status === 403) {
      const retryAfterMs = parseRetryAfterMs(res.headers.get('retry-after'));
      const text = await res.text().catch(() => '');
      const isSecondary =
        res.status === 429 ||
        retryAfterMs !== null ||
        /secondary rate limit|abuse detection/i.test(text);

      if (isSecondary) {
        const delayMs = Math.min(15_000, retryAfterMs ?? computeJitteredBackoffMs(attempt));
        if (attempt < maxRetries) {
          await sleep(delayMs);
          continue;
        }
        throw new GitHubRateLimitError(
          `GitHub secondary rate limit hit (${res.status}). Retry after ${Math.ceil(delayMs / 1000)}s.`,
          delayMs,
          'secondary',
        );
      }

      throw new Error(`GitHub API error (${res.status}): ${text.slice(0, 200)}`);
    }

    // Transient 5xx from GitHub
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      if (attempt < maxRetries) {
        await sleep(computeJitteredBackoffMs(attempt));
        continue;
      }
      throw new Error(`GitHub API transient error (${res.status})`);
    }

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`GitHub API error (${res.status}): ${text.slice(0, 200)}`);
    }

    const data = (await res.json()) as T;
    return { notModified: false, data, etag, rateLimitRemaining };
  }

  throw new Error('GitHub request exhausted retries');
}

const BOT_PATTERN = /(\[bot\]$|^dependabot|^renovate|^github-actions|^vercel\[bot\]$)/i;

export function isBotAuthor(login?: string | null, authorName?: string | null): boolean {
  if (login && BOT_PATTERN.test(login.trim())) return true;
  if (authorName && BOT_PATTERN.test(authorName.trim())) return true;
  return false;
}

export function extractCoAuthors(commitMessage: string): Array<{ name: string; email: string }> {
  const results: Array<{ name: string; email: string }> = [];
  const rx = /^Co-authored-by:\s*(.+?)\s*<([^>\s]+)>/gim;
  let match: RegExpExecArray | null;
  while ((match = rx.exec(commitMessage)) !== null) {
    results.push({ name: match[1].trim(), email: match[2].trim().toLowerCase() });
  }
  return results;
}
