import { describe, expect, it } from 'vitest';
import {
  applyPrivacyFilter,
  DEFAULT_PRIVACY_FILTER_CONFIG,
} from './privacy-filter';

describe('Desktop privacy filter (blocklist + title redaction)', () => {
  it('blocks password managers by default', () => {
    const res = applyPrivacyFilter({
      executableName: 'Bitwarden.exe',
      appName: 'Bitwarden',
      windowTitle: 'My Vault - Bitwarden',
    });
    expect(res).toEqual({ blocked: true, reason: 'blocked_app' });
  });

  it('blocks sensitive banking/incognito/auth window titles by default', () => {
    const banking = applyPrivacyFilter({
      executableName: 'chrome.exe',
      appName: 'Google Chrome',
      windowTitle: 'BPI Online Banking - Transfer',
    });
    expect(banking).toEqual({ blocked: true, reason: 'sensitive_keyword' });

    const incognito = applyPrivacyFilter({
      executableName: 'msedge.exe',
      appName: 'Microsoft Edge',
      windowTitle: 'New InPrivate Tab - Microsoft Edge',
    });
    expect(incognito).toEqual({ blocked: true, reason: 'sensitive_keyword' });
  });

  it('strips windowTitle for per-app never-record-title apps like Discord while keeping duration tracking', () => {
    const res = applyPrivacyFilter({
      executableName: 'discord.exe',
      appName: 'Discord',
      windowTitle: '#private-dm | Secret Chat - Discord',
    });
    expect(res.blocked).toBe(false);
    if (!res.blocked) {
      expect(res.appName).toBe('Discord');
      expect(res.windowTitle).toBeUndefined();
    }
  });

  it('applies custom regex redaction rules to window titles', () => {
    const res = applyPrivacyFilter(
      {
        executableName: 'code.exe',
        appName: 'Visual Studio Code',
        windowTitle: 'client-acme-secret.ts - devtrack - Visual Studio Code',
        workspaceName: 'devtrack',
      },
      {
        ...DEFAULT_PRIVACY_FILTER_CONFIG,
        titleRedactionPatterns: ['client-[a-z0-9-]+'],
      },
    );
    expect(res.blocked).toBe(false);
    if (!res.blocked) {
      expect(res.windowTitle).toBe('[REDACTED].ts - devtrack - Visual Studio Code');
    }
  });
});
