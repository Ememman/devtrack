'use server';

import { cookies } from 'next/headers';
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME, type Locale } from './config';
import { normalizeLocale } from './language-utils';

export async function getLocaleCookie(): Promise<Locale> {
  try {
    const store = await cookies();
    const raw = store.get(LOCALE_COOKIE_NAME)?.value;
    return normalizeLocale(raw ?? DEFAULT_LOCALE);
  } catch {
    return DEFAULT_LOCALE;
  }
}

export async function setLocaleCookie(locale: Locale): Promise<Locale> {
  const normalized = normalizeLocale(locale);
  try {
    const store = await cookies();
    store.set(LOCALE_COOKIE_NAME, normalized, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
  } catch {
    // Ignore in static rendering contexts.
  }
  return normalized;
}
