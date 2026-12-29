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
const WARMUP_TTL_MS = 5 * 60_000;
const WARMUP_RETRY_DELAYS_MS = [2_000, 4_000];

let lastWarmAt = 0;
let warmUpInFlight: Promise<boolean> | null = null;

/**
 * Quietly wakes up the Render API (`/api/v1/health/ping`) in the background
 * with deduplication, 5-minute warm cache, and silent cold-start retries
 * so login/signup requests are instant without showing any waking banner.
 */
export function warmUpApi(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (Date.now() - lastWarmAt < WARMUP_TTL_MS) return Promise.resolve(true);
  if (warmUpInFlight) return warmUpInFlight;

  warmUpInFlight = (async () => {
    const maxAttempts = WARMUP_RETRY_DELAYS_MS.length + 1;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await fetchWithTimeout(
          `${API_BASE_URL}/health/ping`,
          { method: 'GET', cache: 'no-store' },
          DEFAULT_REQUEST_TIMEOUT_MS,
        );
        if (res.ok) {
          lastWarmAt = Date.now();
          return true;
        }
        if (!COLD_START_STATUSES.has(res.status)) {
          return false;
        }
      } catch {
        // Network/timeout during Render cold boot — retry silently below
      }

      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, WARMUP_RETRY_DELAYS_MS[attempt - 1] ?? 3_000));
      }
    }
    return false;
  })().finally(() => {
    warmUpInFlight = null;
  });

  return warmUpInFlight;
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
    _retried = false,
    ...rest
  } = options;
  const method = (rest.method ?? 'GET').toUpperCase();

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

  const maxAttempts = IDEMPOTENT_METHODS.has(method) ? RETRY_DELAYS_MS.length + 1 : 1;
  let response: Response | null = null;
  let lastNetworkError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const slowTimer = setTimeout(() => {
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
      clearTimeout(slowTimer);

      if (COLD_START_STATUSES.has(res.status) && attempt < maxAttempts) {
        emitWakingState({ waking: true, attempt: attempt + 1, maxAttempts });
        await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt - 1] ?? 2000));
        continue;
      }

      response = res;
      if (res.ok || !COLD_START_STATUSES.has(res.status)) {
        emitWakingState({ waking: false, attempt: 0, maxAttempts });
      }
      break;
    } catch (err) {
      clearTimeout(slowTimer);
      lastNetworkError = err;
      if (attempt < maxAttempts) {
        emitWakingState({ waking: true, attempt: attempt + 1, maxAttempts });
        await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt - 1] ?? 2000));
        continue;
      }
      emitWakingState({ waking: false, attempt: 0, maxAttempts });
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
