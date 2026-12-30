import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  SUPPORTED_LOCALES,
  type Locale,
} from './config';

export function isSupportedLocale(value: unknown): value is Locale {
  return (
    typeof value === 'string' &&
    (SUPPORTED_LOCALES as readonly string[]).includes(value)
  );
}

/**
 * Normalizes browser or cookie locale codes (e.g. `tl`, `fil-PH`, `zh-CN`, `ja-JP`, `ko-KR`,
 * `ms-MY`, `th-TH`, `id-ID`) into one of DevTrack's supported locales.
 */
export function normalizeLocale(input?: string | null): Locale {
  if (!input) return DEFAULT_LOCALE;
  const cleaned = input.trim();
  if (isSupportedLocale(cleaned)) return cleaned;

  const lower = cleaned.toLowerCase();
  if (lower.startsWith('fil') || lower.startsWith('tl')) return 'fil';
  if (lower.startsWith('zh')) return 'zh-Hans';
  if (lower.startsWith('ja')) return 'ja';
  if (lower.startsWith('ko')) return 'ko';
  if (lower.startsWith('ms')) return 'ms';
  if (lower.startsWith('th')) return 'th';
  if (lower.startsWith('id') || lower === 'in' || lower.startsWith('in-')) return 'id';
  if (lower.startsWith('en')) return 'en';

  return DEFAULT_LOCALE;
}

export function detectBrowserLocale(): Locale {
  if (typeof navigator === 'undefined') return DEFAULT_LOCALE;
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];
  for (const candidate of candidates) {
    const normalized = normalizeLocale(candidate);
    if (normalized !== DEFAULT_LOCALE || candidate.toLowerCase().startsWith('en')) {
      return normalized;
    }
  }
  return DEFAULT_LOCALE;
}

export function getStoredLocale(): Locale | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw && isSupportedLocale(raw)) return raw;
  } catch {
    // Ignore storage access failures in private browsing modes.
  }
  return null;
}

export function persistLocale(locale: Locale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage access failures.
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
}
