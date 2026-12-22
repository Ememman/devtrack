import { DEFAULT_LOCALE, type Locale } from './config';
import en from './locales/en.json';
import fil from './locales/fil.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import zhHans from './locales/zh-Hans.json';

export type Messages = typeof en;

const MESSAGE_CATALOG: Record<Locale, Messages> = {
  en,
  fil,
  'zh-Hans': zhHans,
  ja,
  ko,
};

export function getMessages(locale: Locale): Messages {
  return MESSAGE_CATALOG[locale] ?? MESSAGE_CATALOG[DEFAULT_LOCALE];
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

export function createTranslator(locale: Locale): TranslateFn {
  const primary = getMessages(locale);
  const fallback = MESSAGE_CATALOG[DEFAULT_LOCALE];

  return (key: string, values?: TranslationValues): string => {
    const found = resolvePath(primary, key) ?? resolvePath(fallback, key) ?? key;
    return interpolate(found, values);
  };
}
