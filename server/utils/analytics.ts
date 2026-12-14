import { createHash } from 'node:crypto';
import { sql } from 'drizzle-orm';
import type { H3Event } from 'h3';
import type { z } from 'zod';
import { isKnownBotUserAgent } from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { normalizeText } from '~/core/normalize';
import {
  AnalyticsActionResultDtoSchema,
  type AnalyticsActionResultDto,
  type AnalyticsDevice,
  type AnalyticsSource,
  type CtaChannel,
  type CtaPlacement,
  type PageKey,
} from '~/domain/analytics';

const VISITED_COOKIE = 'visited_targets';
const MAX_COOKIE_KEYS = 80;

interface VisitedCookiePayload {
  date: string;
  keys: string[];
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

export async function parseAnalyticsBody(event: H3Event): Promise<Record<string, unknown> | null> {
  const body = await readBody<unknown>(event).catch(() => null);
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  if (typeof body === 'string') {
    return tryParseJsonObject(body);
  }

  const raw = await readRawBody(event, 'utf8').catch(() => null);
  return typeof raw === 'string' ? tryParseJsonObject(raw) : null;
}

export async function preparePublicAnalyticsPayload<T>(
  event: H3Event,
  schema: z.ZodType<T>,
): Promise<
  | { ok: true; data: T }
  | { ok: false; response: AnalyticsActionResultDto; isInvalidPayload: boolean }
> {
  const session = await getAdminSession(event);
  if (session.authenticated) {
    return {
      ok: false,
      response: AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'admin' }),
      isInvalidPayload: false,
    };
  }

  const userAgent = getHeader(event, 'user-agent') || '';
  if (isKnownBotUserAgent(userAgent)) {
    return {
      ok: false,
      response: AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'bot' }),
      isInvalidPayload: false,
    };
  }

  const rawBody = await parseAnalyticsBody(event);
  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      ok: false,
      response: AnalyticsActionResultDtoSchema.parse({
        recorded: false,
        reason: 'invalid_payload',
      }),
      isInvalidPayload: true,
    };
  }

  return { ok: true, data: parsed.data };
}

export function readVisitedKeysForToday(event: H3Event, tehranToday: string): string[] {
  const rawCookie = getCookie(event, VISITED_COOKIE);
  if (!rawCookie) return [];

  try {
    const parsed = JSON.parse(rawCookie) as Partial<VisitedCookiePayload>;
    if (parsed.date !== tehranToday || !Array.isArray(parsed.keys)) {
      return [];
    }
    return parsed.keys.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

export function saveVisitedKeyForToday(
  event: H3Event,
  tehranToday: string,
  existingKeys: readonly string[],
  newKey: string,
): void {
  const updatedKeys = [...existingKeys.filter((k) => k !== newKey), newKey].slice(-MAX_COOKIE_KEYS);
  const payload: VisitedCookiePayload = {
    date: tehranToday,
    keys: updatedKeys,
  };

  setCookie(event, VISITED_COOKIE, JSON.stringify(payload), {
    path: '/',
    maxAge: 60 * 60 * 24,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });
}

export async function checkAndMarkServerDedup(
  dedupKey: string,
  ttlSeconds: number,
): Promise<boolean> {
  const storage = useStorage('cache');
  const existing = await storage.getItem<number>(dedupKey);
  if (existing) {
    return true;
  }
  await storage.setItem(dedupKey, Date.now(), { ttl: ttlSeconds });
  return false;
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
  });
}

export async function recordSearchQueryLog(
  event: H3Event,
  rawQuery: string,
  resultCount: number,
): Promise<void> {
  const session = await getAdminSession(event);
  if (session.authenticated) return;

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
