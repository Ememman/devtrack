import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

export interface SafeParseIssue {
  path: ReadonlyArray<PropertyKey>;
  message: string;
}

export interface SafeParseSchema<T = unknown> {
  safeParse(
    input: unknown,
  ):
    | { success: true; data: T }
    | { success: false; error: { issues: ReadonlyArray<SafeParseIssue> } };
}

/**
 * Validates incoming NestJS request payloads directly against shared `@devtrack/validation`
 * Zod schemas so validation rules live in one source of truth instead of duplicating
 * `class-validator` decorators across DTOs.
 */
@Injectable()
export class ZodValidationPipe<T = unknown> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: SafeParseSchema<T>) {}

  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) =>
        i.path.length > 0 ? `${i.path.map(String).join('.')}: ${i.message}` : i.message,
      );
      throw new BadRequestException({
        message: issues.length === 1 ? issues[0] : 'Validation failed',
        errors: issues,
      });
    }
    return parsed.data;
  }
}
