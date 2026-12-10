import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { mapErrorToAppError } from '../../src/errors/errorMapper.js';

describe('mapErrorToAppError()', () => {
  it('maps ZodError to 400 ValidationError with field details', () => {
    const schema = z.object({ selling_price: z.number().positive() });
    let zodErr;
    try {
      schema.parse({ selling_price: -10 });
    } catch (e) {
      zodErr = e;
    }

    const mapped = mapErrorToAppError(zodErr);
    expect(mapped.statusCode).toBe(400);
    expect(mapped.code).toBe('VALIDATION_ERROR');
    expect(mapped.details[0].field).toBe('selling_price');
  });

  it('maps TiDB/MySQL ER_DUP_ENTRY to 409 ConflictError', () => {
    const mapped = mapErrorToAppError({ code: 'ER_DUP_ENTRY' });
    expect(mapped.statusCode).toBe(409);
    expect(mapped.code).toBe('CONFLICT');
  });

  it('masks unexpected errors as generic 500 Internal server error', () => {
    const mapped = mapErrorToAppError(new Error('SELECT * FROM admins password_hash leak'));
    expect(mapped.statusCode).toBe(500);
    expect(mapped.code).toBe('INTERNAL_ERROR');
    expect(mapped.message).toBe('Internal server error');
  });
});
