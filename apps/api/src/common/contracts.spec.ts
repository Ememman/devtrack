import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { RequestLoggingInterceptor } from './interceptors/request-logging.interceptor';

describe('RequestLoggingInterceptor', () => {
  it('generates and attaches X-Request-Id when missing', async () => {
    const interceptor = new RequestLoggingInterceptor();
    const req: Record<string, unknown> = {
      headers: {},
      method: 'GET',
      url: '/api/v1/health',
      originalUrl: '/api/v1/health',
    };
    const setHeader = vi.fn();
    const res = { setHeader, statusCode: 200 };

    const ctx = {
      getType: () => 'http',
      switchToHttp: () => ({
        getRequest: () => req,
        getResponse: () => res,
      }),
    } as unknown as ExecutionContext;

    const next: CallHandler = { handle: () => of({ ok: true }) };
    const result = await lastValueFrom(interceptor.intercept(ctx, next));

    expect(result).toEqual({ ok: true });
    expect(typeof req.requestId).toBe('string');
    expect(setHeader).toHaveBeenCalledWith('X-Request-Id', req.requestId);
  });

  it('propagates a valid caller-supplied X-Request-Id', async () => {
    const interceptor = new RequestLoggingInterceptor();
    const req: Record<string, unknown> = {
      headers: { 'x-request-id': 'req_12345678-abcd' },
      method: 'POST',
      url: '/api/v1/auth/login',
    };
    const setHeader = vi.fn();
    const res = { setHeader, statusCode: 200 };

    const ctx = {
      getType: () => 'http',
      switchToHttp: () => ({
        getRequest: () => req,
        getResponse: () => res,
      }),
    } as unknown as ExecutionContext;

    await lastValueFrom(interceptor.intercept(ctx, { handle: () => of(null) }));
    expect(req.requestId).toBe('req_12345678-abcd');
    expect(setHeader).toHaveBeenCalledWith('X-Request-Id', 'req_12345678-abcd');
  });
});
