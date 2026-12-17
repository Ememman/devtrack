import { randomBytes } from 'crypto';
import { scrubSensitiveString } from './log-scrubber.util';

interface ParsedDsn {
  endpoint: string;
  publicKey: string;
}

function parseSentryDsn(dsn: string): ParsedDsn | null {
  try {
    const url = new URL(dsn.trim());
    const projectId = url.pathname.replace(/^\/+/, '');
    if (!url.username || !projectId) return null;
    return {
      endpoint: `${url.protocol}//${url.host}/api/${projectId}/envelope/`,
      publicKey: url.username,
    };
  } catch {
    return null;
  }
}

/**
 * Lightweight, zero-dependency Sentry Envelope reporter for unhandled 5xx errors.
 * Free-tier friendly: no-op unless `SENTRY_DSN` is explicitly configured.
 * Never transmits request bodies, auth headers, or window titles.
 */
export async function captureExceptionToSentry(
  error: unknown,
  context: { requestId?: string; method?: string; path?: string; statusCode?: number },
): Promise<void> {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  const parsed = parseSentryDsn(dsn);
  if (!parsed) return;

  const eventId = randomBytes(16).toString('hex');
  const errObj = error instanceof Error ? error : new Error(String(error));

  const envelopeHeader = JSON.stringify({
    event_id: eventId,
    dsn,
    sent_at: new Date().toISOString(),
  });
  const itemHeader = JSON.stringify({ type: 'event' });
  const payload = JSON.stringify({
    event_id: eventId,
    timestamp: Math.floor(Date.now() / 1000),
    platform: 'node',
    level: 'error',
    environment: process.env.NODE_ENV ?? 'development',
    release:
      process.env.APP_RELEASE ||
      process.env.RENDER_GIT_COMMIT ||
      'devtrack-api@0.1.0',
    server_name: 'devtrack-api',
    tags: {
      request_id: context.requestId ?? 'unknown',
      http_method: context.method ?? 'UNKNOWN',
      status_code: String(context.statusCode ?? 500),
    },
    extra: {
      path: context.path ?? '',
    },
    exception: {
      values: [
        {
          type: errObj.name || 'Error',
          value: scrubSensitiveString(errObj.message),
        },
      ],
    },
  });

  const body = `${envelopeHeader}\n${itemHeader}\n${payload}`;

  try {
    await fetch(parsed.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-sentry-envelope',
        'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${parsed.publicKey}, sentry_client=devtrack-api/0.1.0`,
      },
      body,
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Never let telemetry failures disrupt API responses
  }
}
