import { createHash, randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import type { H3Event } from 'h3';
import { isBot } from 'isbot';
import type { z } from 'zod';
import { getTehranDateKey } from '~/core/date';
import { normalizeText } from '~/core/normalize';
import type { RateLimitRecord } from '~/core/rateLimit';
import { shiftTehranDateKey } from '~/core/statsUtils';
import type {
  AnalyticsDevice,
  AnalyticsSource,
  CtaChannel,
  CtaIntentAction,
  CtaPlacement,
  CtaVariant,
  PageKey,
} from '~/domain/analytics';

const VISITED_COOKIE = 'visited_targets';
const MAX_COOKIE_KEYS = 60;

export const ENGAGE_BIT_READ = 1;
export const ENGAGE_BIT_ARTICLE_50 = 2;
export const ENGAGE_BIT_INLINE_IMP = 4;
export const ENGAGE_BIT_BOTTOM_IMP = 8;
export const MAX_DAILY_ENGAGED_SECONDS = 600;

export function isKnownBotUserAgent(userAgent: string | null | undefined): boolean {
  const ua = (userAgent ?? '').trim();
  if (!ua) return true;
  return isBot(ua);
}

export interface VisitedCookieState {
  date: string;
  vid: string;
  keys: string[];
  eng: Record<string, number>;
  sec: Record<string, number>;
}

export function buildViewerFingerprint(event: H3Event): string {
  const ip = resolveClientIp(event);
  const ua = getHeader(event, 'user-agent') || '';
  return createHash('sha256').update(`${ip}|${ua}`, 'utf8').digest('hex').slice(0, 24);
}

function tryParseJsonObject(raw: string): Record<string, unknown> | null {
  if (!raw.trim()) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return null;
  }
  return null;
}

async function parseAnalyticsBody(event: H3Event): Promise<Record<string, unknown> | null> {
  const body = await readBody<unknown>(event).catch(() => null);
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  return typeof body === 'string' ? tryParseJsonObject(body) : null;
}

async function isTrackablePublicVisitor(event: H3Event): Promise<boolean> {
  const session = await getAdminSession(event);
  if (session.authenticated) return false;

  const userAgent = getHeader(event, 'user-agent') || '';
  return !isKnownBotUserAgent(userAgent);
}

export interface AnalyticsRateLimitPolicy {
  scope: string;
  maxAttempts: number;
  windowSeconds: number;
}

export async function preparePublicAnalyticsPayload<TSchema extends z.ZodTypeAny>(
  event: H3Event,
  schema: TSchema,
  options?: { rateLimit?: AnalyticsRateLimitPolicy },
): Promise<{ ok: true; data: z.infer<TSchema> } | { ok: false; response: { recorded: false } }> {
  if (!(await isTrackablePublicVisitor(event))) {
    return { ok: false, response: { recorded: false } };
  }

  if (options?.rateLimit) {
    await enforceRateLimit(event, {
      ...options.rateLimit,
      identifier: 'global',
    });
  }

  const rawBody = await parseAnalyticsBody(event);
  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    return { ok: false, response: { recorded: false } };
  }

  return { ok: true, data: parsed.data as z.infer<TSchema> };
}

function sanitizeNumericMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (/^\d+$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      clean[k] = Math.floor(v);
    }
  }
  return clean;
}

function pruneNumericMap(map: Record<string, number>, maxEntries: number): Record<string, number> {
  const entries = Object.entries(map);
  if (entries.length <= maxEntries) {
    return map;
  }
  return Object.fromEntries(entries.slice(-maxEntries));
}

export function readVisitedStateForToday(event: H3Event, tehranToday: string): VisitedCookieState {
  const fallback = (): VisitedCookieState => ({
    date: tehranToday,
    vid: randomUUID().replace(/-/g, '').slice(0, 16),
    keys: [],
    eng: {},
    sec: {},
  });

  const rawCookie = getCookie(event, VISITED_COOKIE);
  if (!rawCookie) return fallback();

  try {
    const parsed = JSON.parse(rawCookie) as Partial<VisitedCookieState>;
    if (parsed.date !== tehranToday || !Array.isArray(parsed.keys)) {
      return fallback();
    }
    const vid =
      typeof parsed.vid === 'string' && /^[a-zA-Z0-9_-]{8,32}$/.test(parsed.vid)
        ? parsed.vid
        : randomUUID().replace(/-/g, '').slice(0, 16);

    return {
      date: tehranToday,
      vid,
      keys: parsed.keys.filter((item): item is string => typeof item === 'string').slice(-MAX_COOKIE_KEYS),
      eng: sanitizeNumericMap(parsed.eng),
      sec: sanitizeNumericMap(parsed.sec),
    };
  } catch {
    return fallback();
  }
}

export function saveVisitedStateForToday(event: H3Event, state: VisitedCookieState): void {
  const payload: VisitedCookieState = {
    date: state.date,
    vid: state.vid,
    keys: state.keys.slice(-MAX_COOKIE_KEYS),
    eng: pruneNumericMap(state.eng, MAX_COOKIE_KEYS),
    sec: pruneNumericMap(state.sec, MAX_COOKIE_KEYS),
  };

  setCookie(event, VISITED_COOKIE, JSON.stringify(payload), {
    path: '/',
    maxAge: 60 * 60 * 24,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });
}

export function resolveVisitorDedupKey(
  event: H3Event,
  tehranToday: string,
  sessionId: string | null | undefined,
): string {
  const rawCookie = getCookie(event, VISITED_COOKIE);
  if (rawCookie) {
    try {
      const parsed = JSON.parse(rawCookie) as Partial<VisitedCookieState>;
      if (
        parsed.date === tehranToday &&
        typeof parsed.vid === 'string' &&
        /^[a-zA-Z0-9_-]{8,32}$/.test(parsed.vid)
      ) {
        return `vid:${parsed.vid}`;
      }
    } catch {
      // Fallback to sessionId/fingerprint
    }
  }
  if (sessionId) {
    return `sid:${sessionId}`;
  }
  return `fp:${buildViewerFingerprint(event)}`;
}

export async function checkAndMarkServerDedup(
  dedupKey: string,
  ttlSeconds: number,
): Promise<boolean> {
  const existing = await getExpiringCacheItem<number>(dedupKey);
  if (existing !== null) {
    return true;
  }
  await setExpiringCacheItem(dedupKey, Date.now(), ttlSeconds);
  return false;
}

export async function resolveValidAnalyticsPostIds(
  postId: number | null,
  attributedPostId: number | null,
): Promise<{ validPostId: number | null; validAttributedId: number | null }> {
  const db = getDb();
  let validPostId: number | null = null;
  let validAttributedId: number | null = null;

  if (postId !== null) {
    const [found] = await db
      .select({ id: schema.posts.id })
      .from(schema.posts)
      .where(eq(schema.posts.id, postId))
      .limit(1);
    validPostId = found?.id ?? null;
  }

  if (attributedPostId !== null) {
    if (attributedPostId === validPostId) {
      validAttributedId = validPostId;
    } else {
      const [foundAttr] = await db
        .select({ id: schema.posts.id })
        .from(schema.posts)
        .where(eq(schema.posts.id, attributedPostId))
        .limit(1);
      validAttributedId = foundAttr?.id ?? null;
    }
  }

  return { validPostId, validAttributedId };
}

export async function recordCtaConversion(params: {
  eventDate: string;
  channel: CtaChannel;
  placement: CtaPlacement;
  pageKey: PageKey;
  postId: number | null;
  attributedPostId: number | null;
  sourceChannel: AnalyticsSource;
  deviceType: AnalyticsDevice;
  sessionId?: string | null;
  ctaVariant?: CtaVariant | null;
}): Promise<void> {
  const db = getDb();
  await db.insert(schema.ctaEvents).values({
    eventDate: params.eventDate,
    channel: params.channel,
    placement: params.placement,
    pageKey: params.pageKey,
    postId: params.postId,
    attributedPostId: params.attributedPostId,
    sourceChannel: params.sourceChannel,
    deviceType: params.deviceType,
    sessionId: params.sessionId ?? null,
    ctaVariant: params.ctaVariant ?? null,
  });
}

export async function recordCtaIntent(params: {
  eventDate: string;
  action: CtaIntentAction;
  placement: CtaPlacement;
  pageKey: PageKey;
  postId: number | null;
  attributedPostId: number | null;
  sourceChannel: AnalyticsSource;
  deviceType: AnalyticsDevice;
  sessionId?: string | null;
  ctaVariant?: CtaVariant | null;
}): Promise<void> {
  const db = getDb();
  await db.insert(schema.ctaIntents).values({
    eventDate: params.eventDate,
    action: params.action,
    placement: params.placement,
    pageKey: params.pageKey,
    postId: params.postId,
    attributedPostId: params.attributedPostId,
    sourceChannel: params.sourceChannel,
    deviceType: params.deviceType,
    sessionId: params.sessionId ?? null,
    ctaVariant: params.ctaVariant ?? null,
  });
}

export async function handlePostAttributedAnalyticsEvent<
  TOutput extends {
    postId: number | null;
    attributedPostId: number | null;
    sessionId?: string | null;
  },
  TInput = TOutput,
>(
  event: H3Event,
  inputSchema: z.ZodType<TOutput, z.ZodTypeDef, TInput>,
  options: {
    rateLimit?: AnalyticsRateLimitPolicy;
    buildDedupKey: (
      data: TOutput,
      tehranToday: string,
      actorKey: string,
    ) => string;
    ttlSeconds: number;
    record: (
      data: TOutput,
      context: { eventDate: string; validPostId: number | null; validAttributedId: number | null },
    ) => Promise<void>;
  },
): Promise<{ recorded: boolean }> {
  const prepared = await preparePublicAnalyticsPayload(event, inputSchema, {
    rateLimit: options.rateLimit,
  });
  if (!prepared.ok) {
    return prepared.response;
  }

  const data = prepared.data as TOutput;
  const tehranToday = getTehranDateKey(new Date());
  const actorKey = resolveVisitorDedupKey(event, tehranToday, data.sessionId);
  const dedupKey = options.buildDedupKey(data, tehranToday, actorKey);
  const isDuplicate = await checkAndMarkServerDedup(dedupKey, options.ttlSeconds);
  if (isDuplicate) {
    return { recorded: false };
  }

  const { validPostId, validAttributedId } = await resolveValidAnalyticsPostIds(
    data.postId,
    data.attributedPostId,
  );

  await options.record(data, {
    eventDate: tehranToday,
    validPostId,
    validAttributedId,
  });

  return { recorded: true };
}

export async function recordSearchQueryLog(
  event: H3Event,
  rawQuery: string,
  resultCount: number,
): Promise<void> {
  if (!(await isTrackablePublicVisitor(event))) return;

  const cleanQuery = normalizeText(rawQuery).toLowerCase().slice(0, 120);
  if (cleanQuery.length < 2) return;

  const tehranToday = getTehranDateKey(new Date());
  const fingerprint = buildViewerFingerprint(event);
  const queryHash = createHash('sha256').update(cleanQuery, 'utf8').digest('hex').slice(0, 16);
  const isDuplicate = await checkAndMarkServerDedup(
    `analytics:search:${tehranToday}:${fingerprint}:${queryHash}`,
    3600,
  );
  if (isDuplicate) return;

  const db = getDb();
  await db
    .insert(schema.searchQueries)
    .values({
      query: cleanQuery,
      searchDate: tehranToday,
      searchCount: 1,
      lastResultCount: resultCount,
    })
    .onConflictDoUpdate({
      target: [schema.searchQueries.query, schema.searchQueries.searchDate],
      set: {
        searchCount: sql`${schema.searchQueries.searchCount} + 1`,
        lastResultCount: resultCount,
      },
    });
}

const DAILY_ANALYTICS_KEY_PREFIXES = [
  'analytics:view:',
  'analytics:engage:',
  'analytics:cta-intent:',
  'analytics:search:',
] as const;

export async function sweepExpiredAnalyticsCache(now: Date = new Date()): Promise<number> {
  const storage = useStorage('cache');
  const keys = await storage.getKeys();
  if (keys.length === 0) return 0;

  const yesterdayTehran = shiftTehranDateKey(getTehranDateKey(now), -1);
  const nowMs = now.getTime();
  let removed = 0;

  for (const key of keys) {
    if (key.startsWith('ratelimit:')) {
      const record = await storage.getItem<RateLimitRecord>(key);
      if (!record || nowMs >= record.resetAt) {
        await storage.removeItem(key);
        removed += 1;
      }
      continue;
    }

    const raw = await storage.getItem<unknown>(key);
    if (isExpiringCacheEntry(raw)) {
      if (nowMs >= raw.expiresAt) {
        await storage.removeItem(key);
        removed += 1;
      }
      continue;
    }

    if (DAILY_ANALYTICS_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      const dateSegment = key.split(':')[2] ?? '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateSegment) && dateSegment < yesterdayTehran) {
        await storage.removeItem(key);
        removed += 1;
      }
      continue;
    }

    if (key.startsWith('analytics:cta:')) {
      if (typeof raw !== 'number' || nowMs - raw > 120_000) {
        await storage.removeItem(key);
        removed += 1;
      }
    }
  }

  return removed;
}
