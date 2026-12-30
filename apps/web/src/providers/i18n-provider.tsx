'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { setLocaleCookie } from '@/i18n/actions';
import { DEFAULT_LOCALE, type Locale } from '@/i18n/config';
import {
  detectBrowserLocale,
  getStoredLocale,
  normalizeLocale,
  persistLocale,
} from '@/i18n/language-utils';
import {
  createTranslator,
  getMessages,
  loadLocaleMessages,
  type Messages,
  type TranslateFn,
} from '@/i18n/messages';

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: TranslateFn;
  messages: Messages;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(normalizeLocale(initialLocale));
  const [activeMessages, setActiveMessages] = useState<Messages>(() =>
    getMessages(normalizeLocale(initialLocale)),
  );

  useEffect(() => {
    const stored = getStoredLocale();
    const resolved = stored ?? detectBrowserLocale();
    if (resolved !== locale) {
      setLocaleState(resolved);
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = resolved;
    }
    // Only hydrate on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadLocaleMessages(locale).then((loaded) => {
      if (!cancelled) {
        setActiveMessages(loaded);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    const normalized = normalizeLocale(next);
    setLocaleState(normalized);
    persistLocale(normalized);
    void setLocaleCookie(normalized);
    void loadLocaleMessages(normalized).then((loaded) => {
      setActiveMessages(loaded);
    });
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      t: createTranslator(locale, activeMessages),
      messages: activeMessages,
    }),
    [locale, setLocale, activeMessages],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: DEFAULT_LOCALE,
      setLocale: () => {},
      t: createTranslator(DEFAULT_LOCALE),
      messages: getMessages(DEFAULT_LOCALE),
    };
  }
  return ctx;
}

export function useTranslations(namespace?: string): TranslateFn {
  const { t } = useI18n();
  return useCallback(
    (key, values) => t(namespace ? `${namespace}.${key}` : key, values),
    [namespace, t],
  );
}
