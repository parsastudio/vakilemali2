import { describe, expect, it } from 'vitest';
import { escapeLikePattern } from '~/core/normalize';
import { isExpiringCacheEntry, isExpiringEntryValid } from '#server/utils/cache';
import { createConcurrencyLimiter } from '#server/utils/db';
import { serializeServerError } from '#server/utils/logger';

describe('core/normalize escapeLikePattern', () => {
  it('escapes SQL LIKE wildcards and backslash characters safely', () => {
    expect(escapeLikePattern('چک 100% صیادی_جدید\\تست')).toBe('چک 100\\% صیادی\\_جدید\\\\تست');
    expect(escapeLikePattern('قرارداد ملکی')).toBe('قرارداد ملکی');
  });
});

describe('server/utils/cache expiring entries', () => {
  it('validates expiring cache entry structure and enforces explicit TTL timestamps', () => {
    const t0 = 1_000_000;
    const entry = { value: { ok: true }, expiresAt: t0 + 60_000 };

    expect(isExpiringCacheEntry(entry)).toBe(true);
    expect(isExpiringCacheEntry(Date.now())).toBe(false);
    expect(isExpiringCacheEntry(null)).toBe(false);

    expect(isExpiringEntryValid(entry, t0 + 59_999)).toBe(true);
    expect(isExpiringEntryValid(entry, t0 + 60_000)).toBe(false);
    expect(isExpiringEntryValid(entry, t0 + 120_000)).toBe(false);
  });
});

describe('server/utils/db createConcurrencyLimiter', () => {
  it('never exceeds the configured concurrency cap', async () => {
    const limit = createConcurrencyLimiter(3);
    let active = 0;
    let peak = 0;

    const results = await Promise.all(
      Array.from({ length: 10 }, (_, idx) =>
        limit(async () => {
          active += 1;
          peak = Math.max(peak, active);
          await new Promise((resolve) => setTimeout(resolve, 10));
          active -= 1;
          return idx * 2;
        }),
      ),
    );

    expect(peak).toBeLessThanOrEqual(3);
    expect(results).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 16, 18]);
  });
});

describe('server/utils/logger serializeServerError', () => {
  it('extracts error metadata safely including nested cause database codes', () => {
    const err = new Error('query failed') as Error & {
      statusCode?: number;
      cause?: { code: string };
    };
    err.statusCode = 500;
    err.cause = { code: '57014' };

    const serialized = serializeServerError(err);
    expect(serialized.name).toBe('Error');
    expect(serialized.message).toBe('query failed');
    expect(serialized.code).toBe('57014');
    expect(serialized.statusCode).toBe(500);

    const nonError = serializeServerError('raw failure');
    expect(nonError).toEqual({
      name: 'UnknownError',
      message: 'raw failure',
    });
  });
});
