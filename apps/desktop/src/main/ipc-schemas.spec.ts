import { describe, expect, it } from 'vitest';
import {
  ipcSaveConfigSchema,
  ipcSetExtensionIdsSchema,
  ipcSetPausedSchema,
} from './ipc-schemas';

describe('Electron IPC Zod schemas', () => {
  it('validates boolean pause state', () => {
    expect(ipcSetPausedSchema.safeParse(true).success).toBe(true);
    expect(ipcSetPausedSchema.safeParse('true').success).toBe(false);
  });

  it('allows HTTPS and localhost HTTP API URLs and rejects insecure remote HTTP', () => {
    expect(
      ipcSaveConfigSchema.safeParse({
        apiUrl: 'https://devtrack-vqsz.onrender.com/api/v1',
        deviceToken: 'dt_dev_abc123',
      }).success,
    ).toBe(true);

    expect(
      ipcSaveConfigSchema.safeParse({
        apiUrl: 'http://localhost:4000/api/v1',
        deviceToken: '',
      }).success,
    ).toBe(true);

    expect(
      ipcSaveConfigSchema.safeParse({
        apiUrl: 'http://evil.example.com/api/v1',
        deviceToken: 'dt_dev_abc123',
      }).success,
    ).toBe(false);

    expect(
      ipcSaveConfigSchema.safeParse({
        apiUrl: 'javascript:alert(1)',
        deviceToken: '',
      }).success,
    ).toBe(false);
  });

  it('validates Chrome/Edge 32-char extension IDs', () => {
    expect(
      ipcSetExtensionIdsSchema.safeParse(['abcdefghijklmnopabcdefghijklmnop']).success,
    ).toBe(true);
    expect(ipcSetExtensionIdsSchema.safeParse(['not-valid-id']).success).toBe(false);
  });
});
