import { and, eq, sql } from 'drizzle-orm';
import { getTehranDateKey } from '~/core/date';
import { PositiveIdSchema } from '~/domain/common';
import { PostViewResultDtoSchema } from '~/domain/post';
import { getDb, schema } from '../../../db';
import { getAdminSession } from '../../../utils/auth';

const VISITED_COOKIE = 'visited_posts';
const BOT_REGEX =
  /bot|crawler|spider|crawling|slurp|bing|google|baidu|yandex|facebookexternalhit|twitterbot|rogerbot|linkedinbot|embedly|quora\slink\spreview|showyoubot|outbrain|pinterest\/0\.|zeitgeist|vkShare|W3C_Validator|whatsapp/i;

export default defineEventHandler(async (event) => {
  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه مقاله نامعتبر است.' });
  }
  const postId = idParsed.data;

  const session = await getAdminSession(event);
  if (session.authenticated) {
    return PostViewResultDtoSchema.parse({ counted: false, reason: 'admin' });
  }

  const userAgent = getHeader(event, 'user-agent') || '';
  if (BOT_REGEX.test(userAgent)) {
    return PostViewResultDtoSchema.parse({ counted: false, reason: 'bot' });
  }

  const rawCookie = getCookie(event, VISITED_COOKIE);
  let visitedIds: number[] = [];
  if (rawCookie) {
    try {
      const parsedCookie = JSON.parse(rawCookie);
      if (Array.isArray(parsedCookie)) {
        visitedIds = parsedCookie.filter((item): item is number => typeof item === 'number');
      }
    } catch {
      visitedIds = [];
    }
  }

  if (visitedIds.includes(postId)) {
    return PostViewResultDtoSchema.parse({ counted: false, reason: 'duplicate' });
  }

  const db = getDb();
  const tehranToday = getTehranDateKey(new Date());

  const updated = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: schema.posts.id })
      .from(schema.posts)
      .where(and(eq(schema.posts.id, postId), eq(schema.posts.status, 'published')))
      .limit(1);

    if (!existing) {
      return false;
    }

    await tx
      .update(schema.posts)
      .set({
        viewCount: sql`${schema.posts.viewCount} + 1`,
      })
      .where(eq(schema.posts.id, postId));

    await tx
      .insert(schema.postViews)
      .values({
        postId,
        viewDate: tehranToday,
        viewCount: 1,
      })
      .onConflictDoUpdate({
        target: [schema.postViews.postId, schema.postViews.viewDate],
        set: {
          viewCount: sql`${schema.postViews.viewCount} + 1`,
        },
      });

    return true;
  });

  if (!updated) {
    return PostViewResultDtoSchema.parse({ counted: false, reason: 'not_found' });
  }

  const nextVisited = [...visitedIds, postId].slice(-50);
  setCookie(event, VISITED_COOKIE, JSON.stringify(nextVisited), {
    path: '/',
    maxAge: 60 * 60 * 12,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });

  return PostViewResultDtoSchema.parse({ counted: true, reason: 'counted' });
});
