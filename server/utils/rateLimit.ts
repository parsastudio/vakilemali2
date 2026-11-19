import type { H3Event } from 'h3';
import {
  evaluateRateLimit,
  type RateLimitPolicy,
  type RateLimitRecord,
} from '~/core/rateLimit';

interface EnforceRateLimitOptions {
  scope: string;
  identifier?: string;
  maxAttempts: number;
  windowSeconds: number;
  errorMessage?: string;
}

export function resolveClientIp(event: H3Event): string {
  const ip = getRequestIP(event, { xForwardedFor: true });
  return ip?.trim() || 'unknown';
}

function buildRateLimitKey(scope: string, ip: string, identifier: string): string {
  const safeScope = scope.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeIp = ip.replace(/[^a-zA-Z0-9_.:-]/g, '_');
  const safeId = identifier.replace(/[^a-zA-Z0-9_.:-]/g, '_').slice(0, 64);
  return `ratelimit:${safeScope}:${safeIp}:${safeId}`;
}

export async function enforceRateLimit(
  event: H3Event,
  options: EnforceRateLimitOptions,
): Promise<void> {
  const storage = useStorage('cache');
  const clientIp = resolveClientIp(event);
  const key = buildRateLimitKey(options.scope, clientIp, options.identifier || 'global');
  const policy: RateLimitPolicy = {
    maxAttempts: options.maxAttempts,
    windowMs: options.windowSeconds * 1000,
  };

  const current = await storage.getItem<RateLimitRecord>(key);
  const evaluation = evaluateRateLimit(current, policy);

  if (!evaluation.allowed) {
    setResponseHeader(event, 'Retry-After', String(evaluation.retryAfterSeconds));
    throw createError({
      statusCode: 429,
      statusMessage: 'Too Many Requests',
      message:
        options.errorMessage ||
        `تعداد درخواست‌های شما بیش از حد مجاز است. لطفاً ${evaluation.retryAfterSeconds} ثانیه دیگر تلاش کنید.`,
    });
  }

  await storage.setItem(key, evaluation.nextRecord, {
    ttl: options.windowSeconds,
  });
}

export async function clearRateLimit(
  event: H3Event,
  scope: string,
  identifier = 'global',
): Promise<void> {
  const storage = useStorage('cache');
  const clientIp = resolveClientIp(event);
  const key = buildRateLimitKey(scope, clientIp, identifier);
  await storage.removeItem(key);
}
