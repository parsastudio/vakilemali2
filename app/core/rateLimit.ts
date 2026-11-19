export interface RateLimitRecord {
  count: number;
  resetAt: number;
}

export interface RateLimitPolicy {
  maxAttempts: number;
  windowMs: number;
}

export interface RateLimitEvaluation {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  nextRecord: RateLimitRecord;
}

export function evaluateRateLimit(
  current: RateLimitRecord | null | undefined,
  policy: RateLimitPolicy,
  nowMs = Date.now(),
): RateLimitEvaluation {
  if (!current || nowMs >= current.resetAt) {
    const nextRecord: RateLimitRecord = {
      count: 1,
      resetAt: nowMs + policy.windowMs,
    };
    return {
      allowed: true,
      remaining: Math.max(0, policy.maxAttempts - 1),
      retryAfterSeconds: Math.ceil(policy.windowMs / 1000),
      nextRecord,
    };
  }

  if (current.count >= policy.maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - nowMs) / 1000)),
      nextRecord: current,
    };
  }

  const nextCount = current.count + 1;
  const nextRecord: RateLimitRecord = {
    count: nextCount,
    resetAt: current.resetAt,
  };

  return {
    allowed: true,
    remaining: Math.max(0, policy.maxAttempts - nextCount),
    retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - nowMs) / 1000)),
    nextRecord,
  };
}
