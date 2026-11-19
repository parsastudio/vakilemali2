import { describe, expect, it } from 'vitest';
import { LoginInputSchema } from '~/domain/auth';
import { evaluateRateLimit } from '~/core/rateLimit';
import { hashPassword, verifyPassword } from '../../server/utils/password';

describe('server/utils/password', () => {
  it('hashes and verifies matching password using scrypt', async () => {
    const hash = await hashPassword('StrongLawyerPass#1405');
    expect(hash.startsWith('scrypt$')).toBe(true);

    await expect(verifyPassword('StrongLawyerPass#1405', hash)).resolves.toBe(true);
    await expect(verifyPassword('wrong-pass', hash)).resolves.toBe(false);
    await expect(verifyPassword('StrongLawyerPass#1405', 'malformed-hash')).resolves.toBe(false);
  });
});

describe('core/rateLimit', () => {
  const policy = { maxAttempts: 3, windowMs: 60_000 };

  it('allows up to maxAttempts and blocks subsequent attempts until window reset', () => {
    const t0 = 1_000_000;

    const r1 = evaluateRateLimit(null, policy, t0);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = evaluateRateLimit(r1.nextRecord, policy, t0 + 1000);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = evaluateRateLimit(r2.nextRecord, policy, t0 + 2000);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);

    const r4 = evaluateRateLimit(r3.nextRecord, policy, t0 + 3000);
    expect(r4.allowed).toBe(false);
    expect(r4.retryAfterSeconds).toBe(57);

    const afterReset = evaluateRateLimit(r4.nextRecord, policy, t0 + 60_001);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(2);
  });
});

describe('domain/auth', () => {
  it('validates login input payload with Zod', () => {
    expect(LoginInputSchema.safeParse({ password: '', rememberMe: false }).success).toBe(false);
    const valid = LoginInputSchema.parse({ password: 'secret', rememberMe: true });
    expect(valid).toEqual({ password: 'secret', rememberMe: true });
  });
});
