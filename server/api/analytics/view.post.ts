import { and, eq, sql } from 'drizzle-orm';
import { getTehranDateKey } from '~/core/date';
import { TrackViewInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  const prepared = await preparePublicAnalyticsPayload(event, TrackViewInputSchema);
  if (!prepared.ok) {
    return prepared.response;
  }

  const payload = prepared.data;
  const { sourceChannel, deviceType } = payload;
  const tehranToday = getTehranDateKey(new Date());
  const targetKey =
    payload.pageKey === 'post' ? `post:${payload.postId}` : `page:${payload.pageKey}`;

  const visitedKeys = readVisitedKeysForToday(event, tehranToday);
  if (visitedKeys.includes(targetKey)) {
    return { recorded: false };
  }

  const fingerprint = buildViewerFingerprint(event);
  const isDuplicateServer = await checkAndMarkServerDedup(
    `analytics:view:${tehranToday}:${targetKey}:${fingerprint}`,
    86400,
  );
  if (isDuplicateServer) {
    return { recorded: false };
  }

  const trafficCounts = {
    viewCount: 1,
    googleViews: sourceChannel === 'google' ? 1 : 0,
    socialViews: sourceChannel === 'social' ? 1 : 0,
    directViews: sourceChannel === 'direct' || sourceChannel === 'referral' ? 1 : 0,
    mobileViews: deviceType === 'mobile' ? 1 : 0,
    desktopViews: deviceType === 'desktop' ? 1 : 0,
  };

  function buildTrafficConflictUpdate<
    TTable extends {
      viewCount: typeof schema.postViews.viewCount;
      googleViews: typeof schema.postViews.googleViews;
      socialViews: typeof schema.postViews.socialViews;
      directViews: typeof schema.postViews.directViews;
      mobileViews: typeof schema.postViews.mobileViews;
      desktopViews: typeof schema.postViews.desktopViews;
    },
  >(table: TTable) {
    return {
      viewCount: sql`${table.viewCount} + 1`,
      googleViews: sql`${table.googleViews} + ${trafficCounts.googleViews}`,
      socialViews: sql`${table.socialViews} + ${trafficCounts.socialViews}`,
      directViews: sql`${table.directViews} + ${trafficCounts.directViews}`,
      mobileViews: sql`${table.mobileViews} + ${trafficCounts.mobileViews}`,
      desktopViews: sql`${table.desktopViews} + ${trafficCounts.desktopViews}`,
    };
  }

  const db = getDb();

  if (payload.pageKey === 'post') {
    const postId = payload.postId;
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
          engagedReads: 0,
          totalEngagedSeconds: 0,
          ...trafficCounts,
        })
        .onConflictDoUpdate({
          target: [schema.postViews.postId, schema.postViews.viewDate],
          set: buildTrafficConflictUpdate(schema.postViews),
        });

      return true;
    });

    if (!recorded) {
      return { recorded: false };
    }
  } else {
    const pageKey = payload.pageKey;
    await db
      .insert(schema.pageViews)
      .values({
        pageKey,
        viewDate: tehranToday,
        ...trafficCounts,
      })
      .onConflictDoUpdate({
        target: [schema.pageViews.pageKey, schema.pageViews.viewDate],
        set: buildTrafficConflictUpdate(schema.pageViews),
      });
  }

  saveVisitedKeyForToday(event, tehranToday, visitedKeys, targetKey);
  return { recorded: true };
});
