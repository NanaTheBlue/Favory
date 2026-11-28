import { zValidator } from '@hono/zod-validator';
import type { ValidationTargets } from 'hono';
import type { ZodType } from 'zod';
import { BadRequestError } from '../errors/app-error';

/** Wraps zValidator so validation errors throw BadRequestError for unified onError handling. */
export function validate<
  Target extends keyof ValidationTargets,
  Schema extends ZodType,
>(target: Target, schema: Schema) {
  return zValidator(target, schema, (result) => {
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      throw new BadRequestError(
        firstIssue?.message ?? 'Validation failed',
        'VALIDATION_ERROR'
      );
    }
  });
}
