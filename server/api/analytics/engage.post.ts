import { and, eq, sql } from 'drizzle-orm';
import { isQualifyingEngagedRead } from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { AnalyticsActionResultDtoSchema, TrackEngageInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  const prepared = await preparePublicAnalyticsPayload(event, TrackEngageInputSchema);
  if (!prepared.ok) {
    return prepared.response;
  }

  const { postId, engagedSeconds, scrollDepthPercent } = prepared.data;
  const tehranToday = getTehranDateKey(new Date());
  const fingerprint = buildViewerFingerprint(event);

  const isDuplicate = await checkAndMarkServerDedup(
    `analytics:engage:${tehranToday}:post:${postId}:${fingerprint}`,
    86400,
  );
  if (isDuplicate) {
    return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'duplicate' });
  }

  const db = getDb();
  const [publishedPost] = await db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(and(eq(schema.posts.id, postId), eq(schema.posts.status, 'published')))
    .limit(1);

  if (!publishedPost) {
    return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'not_found' });
  }

  const engagedInc = isQualifyingEngagedRead(engagedSeconds, scrollDepthPercent) ? 1 : 0;

  await db
    .insert(schema.postViews)
    .values({
      postId,
      viewDate: tehranToday,
      viewCount: 0,
      engagedReads: engagedInc,
      totalEngagedSeconds: engagedSeconds,
      googleViews: 0,
      socialViews: 0,
      directViews: 0,
      mobileViews: 0,
      desktopViews: 0,
    })
    .onConflictDoUpdate({
      target: [schema.postViews.postId, schema.postViews.viewDate],
      set: {
        engagedReads: sql`${schema.postViews.engagedReads} + ${engagedInc}`,
        totalEngagedSeconds: sql`${schema.postViews.totalEngagedSeconds} + ${engagedSeconds}`,
      },
    });

  return AnalyticsActionResultDtoSchema.parse({ recorded: true, reason: 'counted' });
});
