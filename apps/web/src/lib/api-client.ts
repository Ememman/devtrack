import type { ApiErrorResponse, ApiResponse, AuthResponse } from '@devtrack/shared-types';
import { authStorage } from '@/store/auth-storage';

const API_BASE_URL = '/api/v1';

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly details?: string | string[],
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuth?: boolean;
  timeoutMs?: number;
  waitForWake?: boolean;
  _retried?: boolean;
}

export interface ApiWakingState {
  waking: boolean;
  attempt: number;
  maxAttempts: number;
}

type WakingListener = (state: ApiWakingState) => void;
const wakingListeners = new Set<WakingListener>();
let currentWakingState: ApiWakingState = { waking: false, attempt: 0, maxAttempts: 3 };

function emitWakingState(next: ApiWakingState) {
  if (
    currentWakingState.waking === next.waking &&
    currentWakingState.attempt === next.attempt
  ) {
    return;
  }
  currentWakingState = next;
  for (const listener of wakingListeners) {
    listener(next);
  }
}

export function subscribeApiWakingState(listener: WakingListener): () => void {
  wakingListeners.add(listener);
  listener(currentWakingState);
  return () => {
    wakingListeners.delete(listener);
  };
}

const COLD_START_STATUSES = new Set([502, 503, 504]);
const IDEMPOTENT_METHODS = new Set(['GET', 'HEAD']);
const DEFAULT_REQUEST_TIMEOUT_MS = 22_000;
const SLOW_WAKE_THRESHOLD_MS = 3_500;
const RETRY_DELAYS_MS = [1_500, 3_500];
const WARMUP_TTL_MS = 2 * 60_000;
const WARMUP_POLL_DELAY_MS = 2_500;
const DEFAULT_WAIT_FOR_WAKE_MS = 90_000;

let lastWarmAt = 0;
let warmUpInFlight: Promise<boolean> | null = null;

/**
 * Verifies that `/health/ping` returned a genuine NestJS JSON response rather
 * than a Render free-tier HTML cold-start splash page (`SERVICE WAKING UP`).
 */
export async function isPingResponseReady(res: Response): Promise<boolean> {
  if (!res.ok) return false;
  const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
  if (!contentType.includes('application/json')) return false;
  try {
    const json = (await res.json()) as {
      ok?: boolean;
      data?: { ok?: boolean };
    };
    return json?.ok === true || json?.data?.ok === true;
  } catch {
    return false;
  }
}

function isJsonResponse(res: Response): boolean {
  const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
  return contentType.includes('application/json');
}

/**
 * Silently waits until the Render API responds with genuine JSON from
 * `/api/v1/health/ping` (never emitting a waking banner or toast).
 * Used before OAuth redirects and auth submits so the user only sees the
 * button's loading state instead of Render's splash page or transient errors.
 */
export function waitForApiReady(options?: {
  maxWaitMs?: number;
  force?: boolean;
  pollDelayMs?: number;
  requestTimeoutMs?: number;
}): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  const force = options?.force ?? false;
  const maxWaitMs = options?.maxWaitMs ?? DEFAULT_WAIT_FOR_WAKE_MS;
  const pollDelayMs = options?.pollDelayMs ?? WARMUP_POLL_DELAY_MS;
  const requestTimeoutMs = options?.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;

  if (!force && Date.now() - lastWarmAt < WARMUP_TTL_MS) {
    return Promise.resolve(true);
  }
  if (warmUpInFlight && !force) {
    return warmUpInFlight;
  }

  const deadline = Date.now() + maxWaitMs;
  const run = (async () => {
    while (true) {
      const remaining = deadline - Date.now();
      const attemptTimeout = Math.max(2_000, Math.min(requestTimeoutMs, remaining || requestTimeoutMs));

      try {
        const res = await fetchWithTimeout(
          `${API_BASE_URL}/health/ping`,
          { method: 'GET', cache: 'no-store' },
          attemptTimeout,
        );
        if (await isPingResponseReady(res)) {
          lastWarmAt = Date.now();
          return true;
        }
        // Only abort early on explicit non-cold-start JSON 4xx errors
        if (res.status >= 400 && res.status < 500 && isJsonResponse(res)) {
          return false;
        }
      } catch {
        // Network/timeout during Render cold boot — keep polling quietly
      }

      if (Date.now() >= deadline) {
        return false;
      }

      const waitMs = Math.min(pollDelayMs, Math.max(0, deadline - Date.now()));
      if (waitMs > 0) {
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }
  })().finally(() => {
    if (warmUpInFlight === run) {
      warmUpInFlight = null;
    }
  });

  warmUpInFlight = run;
  return run;
}

/**
 * Quietly wakes up the Render API (`/api/v1/health/ping`) in the background
 * with deduplication, 2-minute warm cache, and silent cold-start polling
 * so login/signup/OAuth flows stay instant without showing any waking banner.
 */
export function warmUpApi(): Promise<boolean> {
  return waitForApiReady({ maxWaitMs: DEFAULT_WAIT_FOR_WAKE_MS });
}

/** @internal Exposed for unit tests only. */
export function __resetApiWarmupForTests(): void {
  lastWarmAt = 0;
  warmUpInFlight = null;
  currentWakingState = { waking: false, attempt: 0, maxAttempts: 3 };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

let refreshPromise: Promise<string | null> | null = null;

export async function attemptTokenRefresh(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        const csrfToken = authStorage.getCsrfToken();
        if (csrfToken) {
          headers['X-CSRF-Token'] = csrfToken;
        }

        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers,
          body: JSON.stringify({}),
        });

        if (!res.ok) {
          authStorage.clear();
          return null;
        }

        const json = (await res.json()) as ApiResponse<AuthResponse>;
        authStorage.setTokens(json.data.tokens);
        return json.data.tokens.accessToken;
      } catch {
        authStorage.clear();
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    body,
    headers,
    skipAuth = false,
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    waitForWake = false,
    _retried = false,
    ...rest
  } = options;
  const method = (rest.method ?? 'GET').toUpperCase();

  if (waitForWake) {
    await waitForApiReady();
  }

  const requestId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `web-${crypto.randomUUID()}`
      : `web-${Date.now().toString(36)}`;

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Request-Id': requestId,
    ...(headers as Record<string, string> | undefined),
  };

  if (MUTATING_METHODS.has(method)) {
    const csrfToken = authStorage.getCsrfToken();
    if (csrfToken) {
      requestHeaders['X-CSRF-Token'] = csrfToken;
    }
  }

  if (!skipAuth) {
    const token = authStorage.getAccessToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const maxAttempts =
    IDEMPOTENT_METHODS.has(method)
      ? RETRY_DELAYS_MS.length + 1
      : waitForWake
        ? 2
        : 1;
  let response: Response | null = null;
  let lastNetworkError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const slowTimer = waitForWake
      ? null
      : setTimeout(() => {
          emitWakingState({ waking: true, attempt, maxAttempts });
        }, SLOW_WAKE_THRESHOLD_MS);

    try {
      const res = await fetchWithTimeout(
        `${API_BASE_URL}${endpoint}`,
        {
          ...rest,
          credentials: 'include',
          headers: requestHeaders,
          body: body !== undefined ? JSON.stringify(body) : undefined,
        },
        timeoutMs,
      );
      if (slowTimer) clearTimeout(slowTimer);

      const isRenderSplash = res.ok && !isJsonResponse(res);
      const isColdStartResponse = COLD_START_STATUSES.has(res.status) || isRenderSplash;

      if (isColdStartResponse && attempt < maxAttempts) {
        if (waitForWake) {
          await waitForApiReady({ force: true });
        } else {
          emitWakingState({ waking: true, attempt: attempt + 1, maxAttempts });
          await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt - 1] ?? 2000));
        }
        continue;
      }

      response = res;
      if (res.ok && isJsonResponse(res)) {
        lastWarmAt = Date.now();
      }
      if (!waitForWake && (res.ok || !COLD_START_STATUSES.has(res.status))) {
        emitWakingState({ waking: false, attempt: 0, maxAttempts });
      }
      break;
    } catch (err) {
      if (slowTimer) clearTimeout(slowTimer);
      lastNetworkError = err;
      if (attempt < maxAttempts) {
        if (waitForWake) {
          await waitForApiReady({ force: true });
        } else {
          emitWakingState({ waking: true, attempt: attempt + 1, maxAttempts });
          await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt - 1] ?? 2000));
        }
        continue;
      }
      if (!waitForWake) {
        emitWakingState({ waking: false, attempt: 0, maxAttempts });
      }
      throw new ApiClientError(
        'API server is waking up or unreachable. Please retry in a moment.',
        503,
      );
    }
  }

  if (!response) {
    throw new ApiClientError(
      lastNetworkError instanceof Error
        ? lastNetworkError.message
        : 'API server is waking up or unreachable.',
      503,
    );
  }

  if (response.status === 401 && !skipAuth && !_retried) {
    const newAccessToken = await attemptTokenRefresh();
    if (newAccessToken) {
      return apiRequest<T>(endpoint, { ...options, _retried: true });
    }
  }

  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | ApiErrorResponse
    | null;

  if (!response.ok) {
    const errorPayload = payload as ApiErrorResponse | null;
    const message = Array.isArray(errorPayload?.message)
      ? errorPayload.message.join(', ')
      : (errorPayload?.message ?? `Request failed with status ${response.status}`);
    throw new ApiClientError(message, response.status, errorPayload?.message);
  }

  if (!payload || !('data' in payload)) {
    throw new ApiClientError('Malformed API response', response.status);
  }

  return payload.data;
}
