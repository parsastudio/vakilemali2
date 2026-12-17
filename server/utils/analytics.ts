import { createHash } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import type { H3Event } from 'h3';
import { isBot } from 'isbot';
import type { z } from 'zod';
import { getTehranDateKey } from '~/core/date';
import { normalizeText } from '~/core/normalize';
import type {
  AnalyticsDevice,
  AnalyticsSource,
  CtaChannel,
  CtaIntentAction,
  CtaPlacement,
  PageKey,
} from '~/domain/analytics';

const VISITED_COOKIE = 'visited_targets';
const MAX_COOKIE_KEYS = 80;

export function isKnownBotUserAgent(userAgent: string | null | undefined): boolean {
  const ua = (userAgent ?? '').trim();
  if (!ua) return true;
  return isBot(ua);
}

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
  return typeof body === 'string' ? tryParseJsonObject(body) : null;
}

export async function preparePublicAnalyticsPayload<TSchema extends z.ZodTypeAny>(
  event: H3Event,
  schema: TSchema,
): Promise<{ ok: true; data: z.infer<TSchema> } | { ok: false; response: { recorded: false } }> {
  const session = await getAdminSession(event);
  if (session.authenticated) {
    return { ok: false, response: { recorded: false } };
  }

  const userAgent = getHeader(event, 'user-agent') || '';
  if (isKnownBotUserAgent(userAgent)) {
    return { ok: false, response: { recorded: false } };
  }

  const rawBody = await parseAnalyticsBody(event);
  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    return { ok: false, response: { recorded: false } };
  }

  return { ok: true, data: parsed.data as z.infer<TSchema> };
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

export async function recordCtaIntent(params: {
  eventDate: string;
  action: CtaIntentAction;
  placement: CtaPlacement;
  pageKey: PageKey;
  postId: number | null;
  attributedPostId: number | null;
  sourceChannel: AnalyticsSource;
  deviceType: AnalyticsDevice;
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
  });
}

export async function handlePostAttributedAnalyticsEvent<
  TOutput extends { postId: number | null; attributedPostId: number | null },
  TInput = TOutput,
>(
  event: H3Event,
  inputSchema: z.ZodType<TOutput, z.ZodTypeDef, TInput>,
  options: {
    buildDedupKey: (
      data: TOutput,
      tehranToday: string,
      fingerprint: string,
    ) => string;
    ttlSeconds: number;
    record: (
      data: TOutput,
      context: { eventDate: string; validPostId: number | null; validAttributedId: number | null },
    ) => Promise<void>;
  },
): Promise<{ recorded: boolean }> {
  const prepared = await preparePublicAnalyticsPayload(event, inputSchema);
  if (!prepared.ok) {
    return prepared.response;
  }

  const data = prepared.data as TOutput;
  const tehranToday = getTehranDateKey(new Date());
  const fingerprint = buildViewerFingerprint(event);
  const dedupKey = options.buildDedupKey(data, tehranToday, fingerprint);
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
  const session = await getAdminSession(event);
  if (session.authenticated) return;

  const userAgent = getHeader(event, 'user-agent') || '';
  if (isKnownBotUserAgent(userAgent)) return;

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
