import { and, eq, sql } from 'drizzle-orm';
import { isQualifyingEngagedRead } from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { TrackEngageInputSchema } from '~/domain/analytics';

interface CachedEngageState {
  flags: number;
  seconds: number;
}

export default defineEventHandler(async (event) => {
  const prepared = await preparePublicAnalyticsPayload(event, TrackEngageInputSchema, {
    rateLimit: { scope: 'analytics-engage-ip', maxAttempts: 90, windowSeconds: 60 },
  });
  if (!prepared.ok) {
    return prepared.response;
  }

  const {
    postId,
    engagedSeconds,
    scrollDepthPercent,
    article50Reached,
    inlineImpression,
    bottomImpression,
    sessionId,
  } = prepared.data;

  const tehranToday = getTehranDateKey(new Date());
  const visitedState = readVisitedStateForToday(event, tehranToday);
  const actorKey = resolveVisitorDedupKey(event, tehranToday, sessionId);
  const cacheKey = `analytics:engage:${tehranToday}:post:${postId}:${actorKey}`;
  const storage = useStorage('cache');
  const cached = await storage.getItem<CachedEngageState>(cacheKey);

  const postKey = String(postId);
  const priorFlags = (visitedState.eng[postKey] ?? 0) | (cached?.flags ?? 0);
  const priorSeconds = Math.max(visitedState.sec[postKey] ?? 0, cached?.seconds ?? 0);

  const qualifiesNow = isQualifyingEngagedRead(engagedSeconds, scrollDepthPercent);
  const alreadyEngaged = (priorFlags & ENGAGE_BIT_READ) !== 0;
  const isEngagedVisitor = alreadyEngaged || qualifiesNow;

  const engagedInc = !alreadyEngaged && qualifiesNow ? 1 : 0;
  const article50Inc =
    (article50Reached || scrollDepthPercent >= 50) && (priorFlags & ENGAGE_BIT_ARTICLE_50) === 0
      ? 1
      : 0;
  const inlineImpInc =
    inlineImpression && (priorFlags & ENGAGE_BIT_INLINE_IMP) === 0 ? 1 : 0;
  const bottomImpInc =
    bottomImpression && (priorFlags & ENGAGE_BIT_BOTTOM_IMP) === 0 ? 1 : 0;

  const remainingSecondsBudget = Math.max(0, MAX_DAILY_ENGAGED_SECONDS - priorSeconds);
  const secondsInc = isEngagedVisitor
    ? Math.min(engagedSeconds, remainingSecondsBudget)
    : 0;

  if (
    engagedInc === 0 &&
    secondsInc === 0 &&
    article50Inc === 0 &&
    inlineImpInc === 0 &&
    bottomImpInc === 0
  ) {
    return { recorded: false };
  }

  const db = getDb();
  const [publishedPost] = await db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(and(eq(schema.posts.id, postId), eq(schema.posts.status, 'published')))
    .limit(1);

  if (!publishedPost) {
    return { recorded: false };
  }

  const nextFlags =
    priorFlags |
    (isEngagedVisitor ? ENGAGE_BIT_READ : 0) |
    (article50Inc > 0 ? ENGAGE_BIT_ARTICLE_50 : 0) |
    (inlineImpInc > 0 ? ENGAGE_BIT_INLINE_IMP : 0) |
    (bottomImpInc > 0 ? ENGAGE_BIT_BOTTOM_IMP : 0);
  const nextSeconds = priorSeconds + secondsInc;

  await Promise.all([
    db
      .insert(schema.postViews)
      .values({
        postId,
        viewDate: tehranToday,
        viewCount: 0,
        engagedReads: engagedInc,
        totalEngagedSeconds: secondsInc,
        googleViews: 0,
        socialViews: 0,
        directViews: 0,
        mobileViews: 0,
        desktopViews: 0,
        article50Reads: article50Inc,
        inlineImpressions: inlineImpInc,
        bottomImpressions: bottomImpInc,
      })
      .onConflictDoUpdate({
        target: [schema.postViews.postId, schema.postViews.viewDate],
        set: {
          engagedReads: sql`${schema.postViews.engagedReads} + ${engagedInc}`,
          totalEngagedSeconds: sql`${schema.postViews.totalEngagedSeconds} + ${secondsInc}`,
          article50Reads: sql`${schema.postViews.article50Reads} + ${article50Inc}`,
          inlineImpressions: sql`${schema.postViews.inlineImpressions} + ${inlineImpInc}`,
          bottomImpressions: sql`${schema.postViews.bottomImpressions} + ${bottomImpInc}`,
        },
      }),
    storage.setItem(cacheKey, { flags: nextFlags, seconds: nextSeconds }, { ttl: 86400 }),
  ]);

  visitedState.eng[postKey] = nextFlags;
  visitedState.sec[postKey] = nextSeconds;
  saveVisitedStateForToday(event, visitedState);

  return { recorded: true };
});
