import type { AuthTokens } from '@devtrack/shared-types';

const LEGACY_ACCESS_TOKEN_KEY = 'devtrack_access_token';
const LEGACY_REFRESH_TOKEN_KEY = 'devtrack_refresh_token';
const CSRF_COOKIE_NAME = 'devtrack_csrf_token';

/**
 * Security: Access token lives strictly in JS module memory (never localStorage).
 * Refresh token lives strictly in an HttpOnly, Secure, SameSite=Lax cookie managed by the API.
 */
let inMemoryAccessToken: string | null = null;

function purgeLegacyLocalStorageTokens(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(LEGACY_REFRESH_TOKEN_KEY);
  } catch {
    // Ignore storage access restrictions
  }
}

export const authStorage = {
  getAccessToken(): string | null {
    return inMemoryAccessToken;
  },

  setAccessToken(token: string | null): void {
    purgeLegacyLocalStorageTokens();
    inMemoryAccessToken = token;
  },

  setTokens(tokens: AuthTokens): void {
    purgeLegacyLocalStorageTokens();
    inMemoryAccessToken = tokens.accessToken;
  },

  getCsrfToken(): string | null {
    if (typeof document === 'undefined') return null;
    const prefix = `${CSRF_COOKIE_NAME}=`;
    const parts = document.cookie.split(';');
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        return decodeURIComponent(trimmed.slice(prefix.length));
      }
    }
    return null;
  },

  clear(): void {
    inMemoryAccessToken = null;
    purgeLegacyLocalStorageTokens();
  },
};
