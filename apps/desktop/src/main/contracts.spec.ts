import type {
  BridgeBrowserEventPayload,
  BridgeFocusTimerPayload,
} from '@devtrack/shared-types';
import {
  bridgeBrowserEventSchema,
  bridgeFocusTimerSchema,
  ipcSaveConfigSchema,
  ipcSetExtensionIdsSchema,
} from '@devtrack/validation';
import { describe, expect, it } from 'vitest';

describe('Shared-types & validation contract tests', () => {
  it('validates BridgeBrowserEventPayload against bridgeBrowserEventSchema', () => {
    const payload: BridgeBrowserEventPayload = {
      domain: 'github.com',
      browserName: 'Chrome',
    };
    expect(bridgeBrowserEventSchema.parse(payload)).toEqual({
      domain: 'github.com',
      browserName: 'Chrome',
    });
  });

  it('validates BridgeFocusTimerPayload against bridgeFocusTimerSchema', () => {
    const payload: BridgeFocusTimerPayload = {
      active: true,
      title: 'Deep Work',
      remainingSeconds: 1500,
      targetMinutes: 50,
      running: true,
    };
    expect(bridgeFocusTimerSchema.parse(payload)).toEqual(payload);
  });

  it('rejects non-HTTPS non-localhost API URLs in ipcSaveConfigSchema', () => {
    expect(() =>
      ipcSaveConfigSchema.parse({
        apiUrl: 'http://evil.example.com/api/v1',
        deviceToken: 'tok',
      }),
    ).toThrow();
    expect(
      ipcSaveConfigSchema.parse({
        apiUrl: 'https://devtrack-vqsz.onrender.com/api/v1',
        deviceToken: 'tok',
      }),
    ).toBeTruthy();
    expect(
      ipcSaveConfigSchema.parse({
        apiUrl: 'http://localhost:4000/api/v1',
        deviceToken: '',
      }),
    ).toBeTruthy();
  });

  it('validates 32-char Chrome extension IDs in ipcSetExtensionIdsSchema', () => {
    const validId = 'a'.repeat(32);
    expect(ipcSetExtensionIdsSchema.parse([validId])).toEqual([validId]);
    expect(() => ipcSetExtensionIdsSchema.parse(['not-valid'])).toThrow();
  });
});
