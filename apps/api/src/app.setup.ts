import { INestApplication, RequestMethod, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { mongoSanitizeMiddleware } from './common/security/mongo-sanitize.middleware';

export function configureApp(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');
  const corsOriginsRaw = configService.get<string>(
    'CORS_ORIGINS',
    'http://localhost:3000',
  );
  const corsOrigins = corsOriginsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  // Trust first proxy (Render, Cloudflare, Nginx) so rate limiting & IPs are accurate
  const httpAdapter = app.getHttpAdapter();
  const instance = httpAdapter.getInstance() as { set?: (key: string, val: unknown) => void };
  if (typeof instance.set === 'function') {
    instance.set('trust proxy', 1);
  }

  app.setGlobalPrefix(apiPrefix, {
    exclude: [{ path: '/', method: RequestMethod.GET }],
  });
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
      },
    }),
  );
  app.use(cookieParser());
  app.use(mongoSanitizeMiddleware);

  // Enforce Origin allow-list on state-changing requests carrying browser Origin + cookies
  const allowedOriginSet = new Set(corsOrigins);
  const mutatingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (
      origin &&
      mutatingMethods.has(req.method.toUpperCase()) &&
      !allowedOriginSet.has(origin) &&
      !req.headers['x-device-token'] &&
      !req.headers['x-hub-signature-256']
    ) {
      res.status(403).json({
        success: false,
        statusCode: 403,
        error: 'Forbidden',
        message: 'Untrusted request origin',
        path: req.url.split('?')[0],
        timestamp: new Date().toISOString(),
      });
      return;
    }
    next();
  });

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Device-Token',
      'X-CSRF-Token',
      'X-Idempotency-Key',
      'X-Request-Id',
      'X-Correlation-Id',
    ],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
}
