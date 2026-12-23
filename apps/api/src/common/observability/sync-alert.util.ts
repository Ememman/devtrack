import { scrubSensitiveString } from './log-scrubber.util';

export interface SyncAlertPayload {
  source: string;
  reason: string;
  consecutiveFailures: number;
}

function isSafeHttpsAlertWebhook(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function sendSyncFailureAlert(
  payload: SyncAlertPayload,
  fetchFn: typeof fetch = fetch,
): Promise<{ sent: boolean; reason?: string }> {
  const webhookUrl = process.env.ALERT_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return { sent: false, reason: 'ALERT_WEBHOOK_URL not configured' };
  }
  if (!isSafeHttpsAlertWebhook(webhookUrl)) {
    return { sent: false, reason: 'ALERT_WEBHOOK_URL failed HTTPS/SSRF validation' };
  }

  const scrubbedReason = scrubSensitiveString(payload.reason).slice(0, 400);
  const text = `[DevTrack Alert] ${payload.source} failed (${payload.consecutiveFailures}x): ${scrubbedReason}`;

  try {
    const res = await fetchFn(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // Compatible with Discord (`content`), Slack (`text`), and generic JSON receivers
        content: text,
        text,
        source: payload.source,
        consecutiveFailures: payload.consecutiveFailures,
        timestamp: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(4000),
    });
    return { sent: res.ok };
  } catch {
    return { sent: false, reason: 'network_error' };
  }
}
