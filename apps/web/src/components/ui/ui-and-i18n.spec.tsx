import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Badge } from './badge';
import { Button } from './button';
import { normalizeLocale } from '@/i18n/language-utils';
import { createTranslator, loadLocaleMessages } from '@/i18n/messages';
import en from '@/i18n/locales/en.json';
import fil from '@/i18n/locales/fil.json';
import idLocale from '@/i18n/locales/id.json';
import ja from '@/i18n/locales/ja.json';
import ko from '@/i18n/locales/ko.json';
import ms from '@/i18n/locales/ms.json';
import th from '@/i18n/locales/th.json';
import zhHans from '@/i18n/locales/zh-Hans.json';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

describe('Web UI primitives & 8-locale i18n parity', () => {
  it('renders Badge component with variant styles and children', () => {
    const html = renderToStaticMarkup(
      React.createElement(Badge, { variant: 'productive' }, 'Deep Focus'),
    );
    expect(html).toContain('Deep Focus');
    expect(html).toContain('rounded-full');
  });

  it('applies enhanced Obsidian Ember hover classes across Button variants', () => {
    const primaryHtml = renderToStaticMarkup(
      React.createElement(Button, { variant: 'default' }, 'Sign up'),
    );
    const strokeHtml = renderToStaticMarkup(
      React.createElement(Button, { variant: 'stroke' }, 'Get Started'),
    );
    const surfaceHtml = renderToStaticMarkup(
      React.createElement(Button, { variant: 'surface' }, 'Explore'),
    );
    const emberGhostHtml = renderToStaticMarkup(
      React.createElement(Button, { variant: 'emberGhost' }, 'Try it live'),
    );
    const outlineHtml = renderToStaticMarkup(
      React.createElement(Button, { variant: 'outline' }, 'Log in'),
    );
    const ghostHtml = renderToStaticMarkup(
      React.createElement(Button, { variant: 'ghost' }, 'Cancel'),
    );
    const destructiveHtml = renderToStaticMarkup(
      React.createElement(Button, { variant: 'destructive' }, 'Delete'),
    );
    const linkHtml = renderToStaticMarkup(
      React.createElement(Button, { variant: 'link' }, 'Learn more'),
    );

    expect(primaryHtml).toContain('dt-btn dt-btn-primary');
    expect(strokeHtml).toContain('dt-btn dt-btn-stroke');
    expect(surfaceHtml).toContain('dt-btn dt-btn-surface');
    expect(emberGhostHtml).toContain('dt-btn dt-btn-ember-ghost');
    expect(outlineHtml).toContain('dt-btn dt-btn-outline');
    expect(ghostHtml).toContain('dt-btn dt-btn-ghost');
    expect(destructiveHtml).toContain('dt-btn dt-btn-destructive');
    expect(linkHtml).toContain('dt-btn-link');
  });

  it('maintains 100% key parity across en, fil, zh-Hans, ja, ko, ms, th, and id locale files', () => {
    const enKeys = flattenKeys(en as Record<string, unknown>);
    expect(enKeys.length).toBeGreaterThan(1500);

    const locales: Array<[string, Record<string, unknown>]> = [
      ['fil', fil as Record<string, unknown>],
      ['zh-Hans', zhHans as Record<string, unknown>],
      ['ja', ja as Record<string, unknown>],
      ['ko', ko as Record<string, unknown>],
      ['ms', ms as Record<string, unknown>],
      ['th', th as Record<string, unknown>],
      ['id', idLocale as Record<string, unknown>],
    ];

    for (const [code, dict] of locales) {
      const keys = flattenKeys(dict);
      expect(keys, `Locale ${code} key mismatch vs en.json`).toEqual(enKeys);
    }
  });

  it('normalizes Malaysia (ms), Thailand (th), and Indonesia (id) browser locale codes', () => {
    expect(normalizeLocale('ms-MY')).toBe('ms');
    expect(normalizeLocale('ms')).toBe('ms');
    expect(normalizeLocale('th-TH')).toBe('th');
    expect(normalizeLocale('id-ID')).toBe('id');
    expect(normalizeLocale('in-ID')).toBe('id');
  });

  it('loads locale messages dynamically and falls back cleanly for unknown keys', async () => {
    const tEn = createTranslator('en');
    const msMsgs = await loadLocaleMessages('ms');
    const thMsgs = await loadLocaleMessages('th');
    const idMsgs = await loadLocaleMessages('id');
    const tMs = createTranslator('ms', msMsgs);
    const tTh = createTranslator('th', thMsgs);
    const tId = createTranslator('id', idMsgs);

    expect(tEn('pages.settings.title')).toBe('Settings');
    expect(tMs('pages.settings.title')).toBeTruthy();
    expect(tTh('pages.settings.title')).toBeTruthy();
    expect(tId('pages.settings.title')).toBeTruthy();
    expect(tEn('nonexistent.key.fallback')).toBe('nonexistent.key.fallback');
  });
});
