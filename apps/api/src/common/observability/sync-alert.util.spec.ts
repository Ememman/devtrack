import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendSyncFailureAlert } from './sync-alert.util';

describe('sendSyncFailureAlert (SSRF-safe & secret-scrubbed)', () => {
  const orig = process.env.ALERT_WEBHOOK_URL;

  afterEach(() => {
    if (orig === undefined) delete process.env.ALERT_WEBHOOK_URL;
    else process.env.ALERT_WEBHOOK_URL = orig;
  });

  it('blocks non-HTTPS and private/loopback webhook URLs (SSRF guard)', async () => {
    process.env.ALERT_WEBHOOK_URL = 'http://127.0.0.1:8080/hook';
    const fetchMock = vi.fn();
    const res = await sendSyncFailureAlert(
      { source: 'github.sync', reason: 'timeout', consecutiveFailures: 3 },
      fetchMock as never,
    );
    expect(res.sent).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends scrubbed JSON alert to valid HTTPS webhook', async () => {
    process.env.ALERT_WEBHOOK_URL = 'https://hooks.slack.com/services/T00/B00/XXX';
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    const res = await sendSyncFailureAlert(
      {
        source: 'github.sync',
        reason: 'Token ghp_1234567890abcdef1234567890abcdef1234 failed',
        consecutiveFailures: 3,
      },
      fetchMock as never,
    );
    expect(res.sent).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = String(fetchMock.mock.calls[0][1].body);
    expect(body).not.toContain('ghp_1234567890abcdef');
  });
});
