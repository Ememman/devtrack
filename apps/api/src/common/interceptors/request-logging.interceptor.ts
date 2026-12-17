import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { metricsRegistry } from '../observability/metrics.registry';

export interface RequestWithId extends Request {
  requestId?: string;
}

/**
 * Attaches a stable `X-Request-Id` to every request/response and emits
 * structured JSON access logs (without sensitive headers, cookies, or bodies).
 */
@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const req = http.getRequest<RequestWithId>();
    const res = http.getResponse<Response>();

    const incomingId = req.headers['x-request-id'] ?? req.headers['x-correlation-id'];
    const requestId =
      typeof incomingId === 'string' && /^[a-zA-Z0-9._-]{8,64}$/.test(incomingId)
        ? incomingId
        : randomUUID();

    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Correlation-Id', requestId);

    const startedAt = Date.now();
    const cleanPath = (req.originalUrl || req.url || '').split('?')[0];

    const logCompletion = (statusCode: number) => {
      metricsRegistry.recordHttp(statusCode, cleanPath);
      if (process.env.NODE_ENV === 'test') return;
      const entry = {
        level: statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info',
        type: 'http_request',
        requestId,
        method: req.method,
        path: cleanPath,
        statusCode,
        durationMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      };
      process.stdout.write(`${JSON.stringify(entry)}\n`);
    };

    return next.handle().pipe(
      tap({
        next: () => logCompletion(res.statusCode),
        error: (err: { getStatus?: () => number }) => {
          const status = typeof err?.getStatus === 'function' ? err.getStatus() : 500;
          logCompletion(status);
        },
      }),
    );
  }
}
