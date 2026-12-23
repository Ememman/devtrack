import { DEVTRACK_BRIDGE_SECRET_HEADER } from '@devtrack/shared-types';
import * as http from 'http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocalBridgeServer } from './local-bridge';

function rawRequest(opts: {
  port: number;
  method: string;
  path: string;
  headers?: Record<string, string>;
  body?: string;
}): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: opts.port,
        method: opts.method,
        path: opts.path,
        headers: opts.headers,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({ status: res.statusCode ?? 0, headers: res.headers, body: data });
        });
      },
    );
    req.on('error', reject);
    if (opts.body) req.write(opts.body);
    req.end();
  });
}

describe('LocalBridgeServer security hardening', () => {
  const SECRET = 'dt_br_0123456789abcdef0123456789abcdef0123456789abcdef';
  const EXT_ID = 'abcdefghijklmnopabcdefghijklmnop';
  let bridge: LocalBridgeServer | null = null;

  afterEach(async () => {
    if (bridge) {
      await bridge.stop();
      bridge = null;
    }
  });

  it('rejects DNS rebinding attempts via non-loopback Host header (403)', async () => {
    bridge = new LocalBridgeServer({
      port: 0,
      getSecret: () => SECRET,
      onBrowserEvent: vi.fn(),
    });
    const port = await bridge.start();

    const res = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: {
        Host: 'evil-rebind.attacker.test',
        [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET,
      },
    });

    expect(res.status).toBe(403);
  });

  it('rejects requests from disallowed origins and never emits wildcard CORS (403)', async () => {
    bridge = new LocalBridgeServer({
      port: 0,
      getSecret: () => SECRET,
      onBrowserEvent: vi.fn(),
    });
    const port = await bridge.start();

    const res = await rawRequest({
      port,
      method: 'OPTIONS',
      path: '/focus-timer',
      headers: {
        Origin: 'https://evil.example.com',
        'Access-Control-Request-Private-Network': 'true',
      },
    });

    expect(res.status).toBe(403);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers['access-control-allow-private-network']).toBeUndefined();
  });

  it('allows exact allow-listed web origin and answers Private Network Access preflight (204)', async () => {
    bridge = new LocalBridgeServer({
      port: 0,
      getSecret: () => SECRET,
      getAllowedWebOrigins: () => ['https://devtrack-dun-gamma.vercel.app'],
      onBrowserEvent: vi.fn(),
    });
    const port = await bridge.start();

    const res = await rawRequest({
      port,
      method: 'OPTIONS',
      path: '/focus-timer',
      headers: {
        Origin: 'https://devtrack-dun-gamma.vercel.app',
        'Access-Control-Request-Private-Network': 'true',
      },
    });

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(
      'https://devtrack-dun-gamma.vercel.app',
    );
    expect(res.headers['access-control-allow-private-network']).toBe('true');
    expect(res.headers['vary']).toBe('Origin');
  });

  it('enforces pinned extension IDs when configured', async () => {
    bridge = new LocalBridgeServer({
      port: 0,
      getSecret: () => SECRET,
      getAllowedExtensionIds: () => [EXT_ID],
      onBrowserEvent: vi.fn(),
    });
    const port = await bridge.start();

    const denied = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: {
        Origin: 'chrome-extension://pppppppppppppppppppppppppppppppp',
        [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET,
      },
    });
    expect(denied.status).toBe(403);

    const allowed = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: {
        Origin: `chrome-extension://${EXT_ID}`,
        [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET,
      },
    });
    expect(allowed.status).toBe(200);
    expect(allowed.headers['access-control-allow-origin']).toBe(
      `chrome-extension://${EXT_ID}`,
    );
  });

  it('rejects missing or wrong bridge secret (401) and accepts valid secret (200)', async () => {
    const onBrowserEvent = vi.fn();
    bridge = new LocalBridgeServer({
      port: 0,
      getSecret: () => SECRET,
      onBrowserEvent,
    });
    const port = await bridge.start();

    const missing = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
    });
    expect(missing.status).toBe(401);

    const wrong = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: { [DEVTRACK_BRIDGE_SECRET_HEADER]: 'dt_br_wrong' },
    });
    expect(wrong.status).toBe(401);

    const valid = await rawRequest({
      port,
      method: 'POST',
      path: '/browser-event',
      headers: {
        'Content-Type': 'application/json',
        [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET,
      },
      body: JSON.stringify({ domain: 'github.com', browserName: 'Google Chrome' }),
    });
    expect(valid.status).toBe(200);
    expect(onBrowserEvent).toHaveBeenCalledWith({
      domain: 'github.com',
      browserName: 'Google Chrome',
    });
  });

  it('validates payloads with Zod (400) and enforces body size limit (413)', async () => {
    bridge = new LocalBridgeServer({
      port: 0,
      getSecret: () => SECRET,
      maxBodyBytes: 256,
      onBrowserEvent: vi.fn(),
    });
    const port = await bridge.start();

    const badPayload = await rawRequest({
      port,
      method: 'POST',
      path: '/browser-event',
      headers: {
        'Content-Type': 'application/json',
        [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET,
      },
      body: JSON.stringify({ domain: 'not a valid domain!!' }),
    });
    expect(badPayload.status).toBe(400);

    const oversized = await rawRequest({
      port,
      method: 'POST',
      path: '/focus-timer',
      headers: {
        'Content-Type': 'application/json',
        [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET,
      },
      body: JSON.stringify({ active: true, title: 'x'.repeat(500) }),
    });
    expect(oversized.status).toBe(413);
  });

  it('rate-limits excessive requests (429 with Retry-After)', async () => {
    bridge = new LocalBridgeServer({
      port: 0,
      getSecret: () => SECRET,
      rateLimitMax: 2,
      rateLimitWindowMs: 60_000,
      onBrowserEvent: vi.fn(),
    });
    const port = await bridge.start();

    const r1 = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: { [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET },
    });
    const r2 = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: { [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET },
    });
    const r3 = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: { [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET },
    });

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.headers['retry-after']).toBeDefined();
  });

  it('DESK-01: auto-pins the first authenticated extension ID, blocks other IDs, and allows re-pairing after reset', async () => {
    let pinned: string[] = [];
    const OTHER_EXT_ID = 'pppppppppppppppppppppppppppppppp';

    bridge = new LocalBridgeServer({
      port: 0,
      getSecret: () => SECRET,
      getAllowedExtensionIds: () => pinned,
      onExtensionPaired: (extId) => {
        pinned = [extId];
      },
      onBrowserEvent: vi.fn(),
    });
    const port = await bridge.start();

    // First authenticated request from EXT_ID auto-pins it
    const first = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: {
        Origin: `chrome-extension://${EXT_ID}`,
        [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET,
      },
    });
    expect(first.status).toBe(200);
    expect(pinned).toEqual([EXT_ID]);

    // Second request from a different extension ID is rejected (403)
    const intruder = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: {
        Origin: `chrome-extension://${OTHER_EXT_ID}`,
        [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET,
      },
    });
    expect(intruder.status).toBe(403);

    // Resetting pinned extension IDs allows pairing a replacement extension
    pinned = [];
    const replaced = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: {
        Origin: `chrome-extension://${OTHER_EXT_ID}`,
        [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET,
      },
    });
    expect(replaced.status).toBe(200);
    expect(pinned).toEqual([OTHER_EXT_ID]);
  });

  it('invalidates the old pairing secret immediately upon rotation and accepts the new secret', async () => {
    let activeSecret = SECRET;
    const NEW_SECRET = 'dt_br_fedcba9876543210fedcba9876543210fedcba9876543210';

    bridge = new LocalBridgeServer({
      port: 0,
      getSecret: () => activeSecret,
      onBrowserEvent: vi.fn(),
    });
    const port = await bridge.start();

    const beforeRotate = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: { [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET },
    });
    expect(beforeRotate.status).toBe(200);

    // Rotate secret
    activeSecret = NEW_SECRET;

    const oldAfterRotate = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: { [DEVTRACK_BRIDGE_SECRET_HEADER]: SECRET },
    });
    expect(oldAfterRotate.status).toBe(401);

    const newAfterRotate = await rawRequest({
      port,
      method: 'GET',
      path: '/bridge-health',
      headers: { [DEVTRACK_BRIDGE_SECRET_HEADER]: NEW_SECRET },
    });
    expect(newAfterRotate.status).toBe(200);
  });
});
