import { zValidator } from '@hono/zod-validator';
import type { ValidationTargets } from 'hono';
import type { ZodType } from 'zod';

/** Wraps zValidator so validation errors follow the API's `{ error, code }` envelope. */
export function validate<
  Target extends keyof ValidationTargets,
  Schema extends ZodType,
>(target: Target, schema: Schema) {
  return zValidator(target, schema, (result, c) => {
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      return c.json(
        {
          error: firstIssue?.message ?? 'Validation failed',
          code: 'VALIDATION_ERROR',
        },
        400
      );
    }
  });
}
