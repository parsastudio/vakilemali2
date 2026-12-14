import { and, eq, sql } from 'drizzle-orm';
import { isKnownBotUserAgent } from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { AnalyticsActionResultDtoSchema, TrackViewInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  const session = await getAdminSession(event);
  if (session.authenticated) {
    return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'admin' });
  }

  const userAgent = getHeader(event, 'user-agent') || '';
  if (isKnownBotUserAgent(userAgent)) {
    return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'bot' });
  }

  const rawBody = await parseAnalyticsBody(event);
  const parsed = TrackViewInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'اطلاعات بازدید نامعتبر است.' });
  }

  const { pageKey, postId, sourceChannel, deviceType } = parsed.data;
  const tehranToday = getTehranDateKey(new Date());
  const targetKey = pageKey === 'post' && postId !== null ? `post:${postId}` : `page:${pageKey}`;

  const visitedKeys = readVisitedKeysForToday(event, tehranToday);
  if (visitedKeys.includes(targetKey)) {
    return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'duplicate_cookie' });
  }

  const fingerprint = buildViewerFingerprint(event);
  const isDuplicateServer = await checkAndMarkServerDedup(
    `analytics:view:${tehranToday}:${targetKey}:${fingerprint}`,
    86400,
  );
  if (isDuplicateServer) {
    return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'duplicate_server' });
  }

  const googleInc = sourceChannel === 'google' ? 1 : 0;
  const socialInc = sourceChannel === 'social' ? 1 : 0;
  const directInc = sourceChannel === 'direct' || sourceChannel === 'referral' ? 1 : 0;
  const mobileInc = deviceType === 'mobile' ? 1 : 0;
  const desktopInc = deviceType === 'desktop' ? 1 : 0;

  const db = getDb();

  if (pageKey === 'post' && postId !== null) {
    const recorded = await db.transaction(async (tx) => {
      const [updatedPost] = await tx
        .update(schema.posts)
        .set({
          viewCount: sql`${schema.posts.viewCount} + 1`,
        })
        .where(and(eq(schema.posts.id, postId), eq(schema.posts.status, 'published')))
        .returning({ id: schema.posts.id });

      if (!updatedPost) {
        return false;
      }

      await tx
        .insert(schema.postViews)
        .values({
          postId,
          viewDate: tehranToday,
          viewCount: 1,
          engagedReads: 0,
          totalEngagedSeconds: 0,
          googleViews: googleInc,
          socialViews: socialInc,
          directViews: directInc,
          mobileViews: mobileInc,
          desktopViews: desktopInc,
        })
        .onConflictDoUpdate({
          target: [schema.postViews.postId, schema.postViews.viewDate],
          set: {
            viewCount: sql`${schema.postViews.viewCount} + 1`,
            googleViews: sql`${schema.postViews.googleViews} + ${googleInc}`,
            socialViews: sql`${schema.postViews.socialViews} + ${socialInc}`,
            directViews: sql`${schema.postViews.directViews} + ${directInc}`,
            mobileViews: sql`${schema.postViews.mobileViews} + ${mobileInc}`,
            desktopViews: sql`${schema.postViews.desktopViews} + ${desktopInc}`,
          },
        });

      return true;
    });

    if (!recorded) {
      return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'not_found' });
    }
  } else if (pageKey !== 'post') {
    await db
      .insert(schema.pageViews)
      .values({
        pageKey,
        viewDate: tehranToday,
        viewCount: 1,
        googleViews: googleInc,
        socialViews: socialInc,
        directViews: directInc,
        mobileViews: mobileInc,
        desktopViews: desktopInc,
      })
      .onConflictDoUpdate({
        target: [schema.pageViews.pageKey, schema.pageViews.viewDate],
        set: {
          viewCount: sql`${schema.pageViews.viewCount} + 1`,
          googleViews: sql`${schema.pageViews.googleViews} + ${googleInc}`,
          socialViews: sql`${schema.pageViews.socialViews} + ${socialInc}`,
          directViews: sql`${schema.pageViews.directViews} + ${directInc}`,
          mobileViews: sql`${schema.pageViews.mobileViews} + ${mobileInc}`,
          desktopViews: sql`${schema.pageViews.desktopViews} + ${desktopInc}`,
        },
      });
  }

  saveVisitedKeyForToday(event, tehranToday, visitedKeys, targetKey);
  return AnalyticsActionResultDtoSchema.parse({ recorded: true, reason: 'counted' });
});
