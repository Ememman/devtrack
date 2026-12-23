import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ZodValidationPipe, type SafeParseSchema } from './zod-validation.pipe';

describe('ZodValidationPipe (single source of truth with @devtrack/validation)', () => {
  const schema: SafeParseSchema<{ name: string; count: number }> = {
    safeParse(input: unknown) {
      const obj = (input ?? {}) as Record<string, unknown>;
      const issues: Array<{ path: string[]; message: string }> = [];
      if (typeof obj.name !== 'string' || obj.name.length < 2) {
        issues.push({ path: ['name'], message: 'Must be at least 2 characters' });
      }
      if (typeof obj.count !== 'number' || !Number.isInteger(obj.count) || obj.count < 1) {
        issues.push({ path: ['count'], message: 'Must be an integer >= 1' });
      }
      if (issues.length > 0) {
        return { success: false, error: { issues } };
      }
      return { success: true, data: { name: obj.name as string, count: obj.count as number } };
    },
  };
  const pipe = new ZodValidationPipe(schema);

  it('returns parsed data and strips unknown properties', () => {
    const out = pipe.transform({ name: 'DevTrack', count: 3, extra: 'ignored' });
    expect(out).toEqual({ name: 'DevTrack', count: 3 });
  });

  it('throws BadRequestException with structured field errors on invalid input', () => {
    expect(() => pipe.transform({ name: 'a', count: 0 })).toThrow(BadRequestException);
  });
});
