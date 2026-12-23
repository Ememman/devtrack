import {
  DEVTRACK_BRIDGE_HOST,
  DEVTRACK_BRIDGE_SECRET_HEADER,
  type BridgeBrowserEventPayload,
  type BridgeFocusTimerPayload,
  type BridgeHealthResponse,
} from '@devtrack/shared-types';
import {
  bridgeBrowserEventSchema,
  bridgeFocusTimerSchema,
} from '@devtrack/validation';
import { timingSafeEqual } from 'crypto';
import * as http from 'http';

export interface LocalBridgeOptions {
  port: number;
  getSecret: () => string;
  getAllowedWebOrigins?: () => string[];
  getAllowedExtensionIds?: () => string[];
  onExtensionPaired?: (extensionId: string) => void;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
  maxBodyBytes?: number;
  onBrowserEvent: (payload: BridgeBrowserEventPayload) => void;
  onFocusTimerUpdate?: (payload: BridgeFocusTimerPayload) => void;
}

const DEFAULT_WEB_ORIGINS = [
  'https://devtrack-dun-gamma.vercel.app',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

const EXTENSION_ORIGIN_REGEX = /^(chrome-extension|edge-extension):\/\/([a-p]{32})$/i;

function safeCompare(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export class LocalBridgeServer {
  private server: http.Server | null = null;
  private boundPort: number;
  private readonly rateBuckets = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly options: LocalBridgeOptions) {
    this.boundPort = options.port;
  }

  getPort(): number {
    return this.boundPort;
  }

  start(): Promise<number> {
    return new Promise((resolve, reject) => {
      this.server = http.createServer((req, res) => {
        this.handleRequest(req, res);
      });

      this.server.on('error', reject);
      this.server.listen(this.options.port, DEVTRACK_BRIDGE_HOST, () => {
        const addr = this.server?.address();
        if (addr && typeof addr === 'object') {
          this.boundPort = addr.port;
        }
        resolve(this.boundPort);
      });
    });
  }

  stop(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.server) {
        resolve();
        return;
      }
      this.server.close(() => {
        this.server = null;
        resolve();
      });
    });
  }

  private isValidHost(hostHeader: string | undefined): boolean {
    if (!hostHeader) return false;
    const normalized = hostHeader.trim().toLowerCase();
    const allowedHosts = new Set([
      '127.0.0.1',
      `127.0.0.1:${this.boundPort}`,
      'localhost',
      `localhost:${this.boundPort}`,
    ]);
    return allowedHosts.has(normalized);
  }

  private isAllowedOrigin(origin: string): boolean {
    const clean = origin.trim();
    const webOrigins = new Set(
      (this.options.getAllowedWebOrigins?.() ?? DEFAULT_WEB_ORIGINS)
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean),
    );
    if (webOrigins.has(clean)) return true;

    const extMatch = clean.match(EXTENSION_ORIGIN_REGEX);
    if (extMatch) {
      const extId = extMatch[2].toLowerCase();
      const pinnedIds = (this.options.getAllowedExtensionIds?.() ?? [])
        .map((id) => id.trim().toLowerCase())
        .filter(Boolean);
      return pinnedIds.length === 0 || pinnedIds.includes(extId);
    }

    return false;
  }

  private checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
    const max = this.options.rateLimitMax ?? 120;
    const windowMs = this.options.rateLimitWindowMs ?? 60_000;
    const now = Date.now();
    const existing = this.rateBuckets.get(clientKey);

    if (!existing || now >= existing.resetAt) {
      this.rateBuckets.set(clientKey, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterSec: 0 };
    }

    existing.count += 1;
    if (existing.count > max) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }

    return { allowed: true, retryAfterSec: 0 };
  }

  private sendJson(res: http.ServerResponse, status: number, body: unknown): void {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify(body));
  }

  private handleRequest(req: http.IncomingMessage, res: http.ServerResponse): void {
    if (!this.isValidHost(req.headers.host)) {
      this.sendJson(res, 403, { error: 'Forbidden host' });
      return;
    }

    const originHeader = req.headers.origin;
    if (originHeader) {
      if (!this.isAllowedOrigin(originHeader)) {
        this.sendJson(res, 403, { error: 'Forbidden origin' });
        return;
      }
      res.setHeader('Access-Control-Allow-Origin', originHeader);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        `Content-Type, ${DEVTRACK_BRIDGE_SECRET_HEADER}`,
      );
      if (req.headers['access-control-request-private-network'] === 'true') {
        res.setHeader('Access-Control-Allow-Private-Network', 'true');
      }
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const remoteKey = req.socket.remoteAddress ?? 'loopback';
    const rl = this.checkRateLimit(remoteKey);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      this.sendJson(res, 429, { error: 'Too many requests' });
      return;
    }

    const receivedSecret = req.headers[DEVTRACK_BRIDGE_SECRET_HEADER.toLowerCase()];
    const secretStr = Array.isArray(receivedSecret) ? receivedSecret[0] : receivedSecret ?? '';
    const expectedSecret = this.options.getSecret();
    if (!expectedSecret || !safeCompare(secretStr, expectedSecret)) {
      this.sendJson(res, 401, { error: 'Invalid or missing bridge secret' });
      return;
    }

    // DESK-01: Auto-pin the first authenticated browser extension ID when none is pinned yet
    if (originHeader && this.options.onExtensionPaired) {
      const extMatch = originHeader.trim().match(EXTENSION_ORIGIN_REGEX);
      if (extMatch) {
        const pinnedIds = (this.options.getAllowedExtensionIds?.() ?? [])
          .map((id) => id.trim().toLowerCase())
          .filter(Boolean);
        if (pinnedIds.length === 0) {
          this.options.onExtensionPaired(extMatch[2].toLowerCase());
        }
      }
    }

    if (req.method === 'GET' && req.url === '/bridge-health') {
      const payload: BridgeHealthResponse = {
        ok: true,
        service: 'devtrack-desktop-bridge',
        version: '0.1.0',
        paired: true,
      };
      this.sendJson(res, 200, payload);
      return;
    }

    if (req.method === 'POST' && (req.url === '/browser-event' || req.url === '/focus-timer')) {
      const maxBytes = this.options.maxBodyBytes ?? 8192;
      let totalBytes = 0;
      let aborted = false;
      const chunks: Buffer[] = [];

      req.on('data', (chunk: Buffer) => {
        if (aborted) return;
        totalBytes += chunk.length;
        if (totalBytes > maxBytes) {
          aborted = true;
          this.sendJson(res, 413, { error: 'Payload too large' });
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });

      req.on('end', () => {
        if (aborted) return;
        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        } catch {
          this.sendJson(res, 400, { error: 'Malformed JSON body' });
          return;
        }

        if (req.url === '/browser-event') {
          const result = bridgeBrowserEventSchema.safeParse(parsedJson);
          if (!result.success) {
            this.sendJson(res, 400, { error: 'Invalid browser event payload' });
            return;
          }
          this.options.onBrowserEvent(result.data);
          this.sendJson(res, 200, { ok: true });
          return;
        }

        const result = bridgeFocusTimerSchema.safeParse(parsedJson);
        if (!result.success) {
          this.sendJson(res, 400, { error: 'Invalid focus timer payload' });
          return;
        }
        this.options.onFocusTimerUpdate?.(result.data);
        this.sendJson(res, 200, { ok: true });
      });
      return;
    }

    this.sendJson(res, 404, { error: 'Not found' });
  }
}
