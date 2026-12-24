import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TOAST_VARIANT_STYLES, ToastProvider } from './toast-provider';

describe('ToastProvider Obsidian Ember theme', () => {
  it('renders children safely during SSR without document portal crash', () => {
    const html = renderToStaticMarkup(
      React.createElement(ToastProvider, null, React.createElement('div', null, 'Workspace')),
    );
    expect(html).toContain('Workspace');
  });

  it('defines light and dark system theme styles for all 4 toast variants', () => {
    const variants = ['success', 'error', 'warning', 'info'] as const;
    for (const variant of variants) {
      const style = TOAST_VARIANT_STYLES[variant];
      expect(style.accentText).toBeTruthy();
      expect(style.progressBar).toBeTruthy();
      expect(style.countPill).toBeTruthy();
      expect(style.actionBtn).toBeTruthy();
    }
    expect(TOAST_VARIANT_STYLES.info.accentText).toContain('text-primary');
    expect(TOAST_VARIANT_STYLES.info.progressBar).toContain('bg-primary');
  });
});
