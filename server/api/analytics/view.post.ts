import { and, eq, sql, type Column } from 'drizzle-orm';
import { getTehranDateKey } from '~/core/date';
import { TrackViewInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  const prepared = await preparePublicAnalyticsPayload(event, TrackViewInputSchema, {
    rateLimit: { scope: 'analytics-view-ip', maxAttempts: 60, windowSeconds: 60 },
  });
  if (!prepared.ok) {
    return prepared.response;
  }

  const payload = prepared.data;
  const { sourceChannel, deviceType } = payload;
  const tehranToday = getTehranDateKey(new Date());
  const targetKey =
    payload.pageKey === 'post' ? `post:${payload.postId}` : `page:${payload.pageKey}`;

  const visitedState = readVisitedStateForToday(event, tehranToday);
  if (visitedState.keys.includes(targetKey)) {
    return { recorded: false };
  }

  const actorKey = payload.sessionId
    ? `sid:${payload.sessionId}`
    : `fp:${buildViewerFingerprint(event)}`;
  const isDuplicateServer = await checkAndMarkServerDedup(
    `analytics:view:${tehranToday}:${targetKey}:${actorKey}`,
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
      viewCount: Column;
      googleViews: Column;
      socialViews: Column;
      directViews: Column;
      mobileViews: Column;
      desktopViews: Column;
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
          article50Reads: 0,
          inlineImpressions: 0,
          bottomImpressions: 0,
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

  visitedState.keys = [...visitedState.keys.filter((k) => k !== targetKey), targetKey];
  saveVisitedStateForToday(event, visitedState);
  return { recorded: true };
});
