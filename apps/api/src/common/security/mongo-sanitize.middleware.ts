import type { NextFunction, Request, Response } from 'express';

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively strips MongoDB operator keys (`$...`) and prototype-pollution keys
 * from untrusted request payloads, query objects, and route params.
 */
export function sanitizeMongoObject<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeMongoObject(item)) as unknown as T;
  }
  const input = value as Record<string, unknown>;
  const cleaned: Record<string, unknown> = {};
  for (const key of Object.keys(input)) {
    if (DANGEROUS_KEYS.has(key) || key.startsWith('$') || key.includes('\0')) {
      continue;
    }
    cleaned[key] = sanitizeMongoObject(input[key]);
  }
  return cleaned as T;
}

export function mongoSanitizeMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeMongoObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (DANGEROUS_KEYS.has(key) || key.startsWith('$')) {
        delete (req.query as Record<string, unknown>)[key];
      }
    }
  }
  next();
}
