import { DEFAULT_LOCALE, type Locale } from './config';
import en from './locales/en.json';

export type Messages = Record<string, unknown>;

const LOADED_CATALOG: Partial<Record<Locale, Messages>> = {
  en: en as unknown as Messages,
};

const LOCALE_LOADERS: Record<Locale, () => Promise<Messages>> = {
  en: async () => en as unknown as Messages,
  fil: async () => (await import('./locales/fil.json')).default as unknown as Messages,
  'zh-Hans': async () => (await import('./locales/zh-Hans.json')).default as unknown as Messages,
  ja: async () => (await import('./locales/ja.json')).default as unknown as Messages,
  ko: async () => (await import('./locales/ko.json')).default as unknown as Messages,
  ms: async () => (await import('./locales/ms.json')).default as unknown as Messages,
  th: async () => (await import('./locales/th.json')).default as unknown as Messages,
  id: async () => (await import('./locales/id.json')).default as unknown as Messages,
};

export async function loadLocaleMessages(locale: Locale): Promise<Messages> {
  const cached = LOADED_CATALOG[locale];
  if (cached) return cached;
  const loader = LOCALE_LOADERS[locale] ?? LOCALE_LOADERS[DEFAULT_LOCALE];
  const loaded = await loader();
  LOADED_CATALOG[locale] = loaded;
  return loaded;
}

export function getMessages(locale: Locale): Messages {
  return LOADED_CATALOG[locale] ?? (en as unknown as Messages);
}

function resolvePath(source: unknown, key: string): string | undefined {
  const parts = key.split('.');
  let current: unknown = source;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

export type TranslationValues = Record<string, string | number>;

export function interpolate(template: string, values?: TranslationValues): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (_match, token: string) =>
    token in values ? String(values[token]) : `{${token}}`,
  );
}

export type TranslateFn = (key: string, values?: TranslationValues) => string;

export function createTranslator(locale: Locale, messagesOverride?: Messages): TranslateFn {
  const primary = messagesOverride ?? getMessages(locale);
  const fallback = en as unknown as Messages;

  return (key: string, values?: TranslationValues): string => {
    const found = resolvePath(primary, key) ?? resolvePath(fallback, key) ?? key;
    return interpolate(found, values);
  };
}
