export const SUPPORTED_LOCALES = [
  'en',
  'fil',
  'zh-Hans',
  'ja',
  'ko',
  'ms',
  'th',
  'id',
] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_COOKIE_NAME = 'devtrack_locale';
export const LOCALE_STORAGE_KEY = 'devtrack_locale';

export interface LocaleMeta {
  code: Locale;
  name: string;
  nativeName: string;
  shortLabel: string;
  bcp47: string;
}

export const LOCALE_METADATA: Record<Locale, LocaleMeta> = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    shortLabel: 'EN',
    bcp47: 'en-US',
  },
  fil: {
    code: 'fil',
    name: 'Filipino',
    nativeName: 'Filipino',
    shortLabel: 'FIL',
    bcp47: 'fil-PH',
  },
  'zh-Hans': {
    code: 'zh-Hans',
    name: 'Chinese (Simplified)',
    nativeName: '简体中文',
    shortLabel: '中文',
    bcp47: 'zh-Hans',
  },
  ja: {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    shortLabel: '日本語',
    bcp47: 'ja-JP',
  },
  ko: {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    shortLabel: '한국어',
    bcp47: 'ko-KR',
  },
  ms: {
    code: 'ms',
    name: 'Malay (Malaysia)',
    nativeName: 'Bahasa Melayu',
    shortLabel: 'MY',
    bcp47: 'ms-MY',
  },
  th: {
    code: 'th',
    name: 'Thai (Thailand)',
    nativeName: 'ภาษาไทย',
    shortLabel: 'TH',
    bcp47: 'th-TH',
  },
  id: {
    code: 'id',
    name: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
    shortLabel: 'ID',
    bcp47: 'id-ID',
  },
};
