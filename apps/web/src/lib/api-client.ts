import type { ApiErrorResponse, ApiResponse, AuthResponse } from '@devtrack/shared-types';
import { authStorage } from '@/store/auth-storage';

/**
 * Same-origin proxy path handled by Next.js rewrites -> NestJS API.
 * Keeps HttpOnly refresh cookies and CSRF cookies strictly same-site across Vercel + Render.
 */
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
  _retried?: boolean;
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
  const { body, headers, skipAuth = false, _retried = false, ...rest } = options;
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

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...rest,
    credentials: 'include',
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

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
