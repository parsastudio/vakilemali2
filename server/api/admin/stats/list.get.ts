import { and, desc, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import {
  buildStaticPageBreakdown,
  mergeDailyTrafficTrends,
  resolveStatsDateRange,
} from '~/core/statsUtils';
import { type StatsListDto, StatsListQuerySchema } from '~/domain/stats';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  setResponseHeader(event, 'Cache-Control', CACHE_CONTROL_PRIVATE_NO_STORE);

  const { period, startDate: jStart, endDate: jEnd } = validateWithSchema(
    StatsListQuerySchema,
    getQuery(event),
    'پارامترهای فیلتر آمار نامعتبر است.',
  );
  const { startDate, endDate, chartStartDate, rangeLabel } = resolveStatsDateRange(
    period,
    jStart,
    jEnd,
  );

  const isCacheablePeriod = period !== 'custom';
  const cacheKey = `stats:list:${period}:${startDate}:${endDate}`;
  if (isCacheablePeriod) {
    const cached = await getExpiringCacheItem<StatsListDto>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const db = getDb();
  const limitDb = createConcurrencyLimiter(3);

  const [
    postTotalRow,
    pageTotalRow,
    pageBreakdownRows,
    [totalConversionRow],
    [totalIntentRow],
    ctaPerPostRows,
    intentPerPostRows,
    postRows,
    postTrendRows,
    pageTrendRows,
  ] = await Promise.all([
    limitDb(() => queryTrafficSummaryTotals('postViews', startDate, endDate)),
    limitDb(() => queryTrafficSummaryTotals('pageViews', startDate, endDate)),
    limitDb(() => queryPageViewsBreakdown(startDate, endDate)),
    limitDb(() =>
      db
        .select({
          total: sql<number>`COUNT(*)::int`,
        })
        .from(schema.ctaEvents)
        .where(and(gte(schema.ctaEvents.eventDate, startDate), lte(schema.ctaEvents.eventDate, endDate))),
    ),
    limitDb(() =>
      db
        .select({
          total: sql<number>`COUNT(*)::int`,
        })
        .from(schema.ctaIntents)
        .where(and(gte(schema.ctaIntents.eventDate, startDate), lte(schema.ctaIntents.eventDate, endDate))),
    ),
    limitDb(() => queryAttributedPostCounts('ctaEvents', startDate, endDate)),
    limitDb(() => queryAttributedPostCounts('ctaIntents', startDate, endDate)),
    limitDb(() =>
      db
        .select({
          id: schema.posts.id,
          title: schema.posts.title,
          slug: schema.posts.slug,
          periodViews: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
          engagedReads: sql<number>`COALESCE(SUM(${schema.postViews.engagedReads}), 0)::int`,
          article50Reads: sql<number>`COALESCE(SUM(${schema.postViews.article50Reads}), 0)::int`,
          inlineImpressions: sql<number>`COALESCE(SUM(${schema.postViews.inlineImpressions}), 0)::int`,
          bottomImpressions: sql<number>`COALESCE(SUM(${schema.postViews.bottomImpressions}), 0)::int`,
          totalEngagedSeconds: sql<number>`COALESCE(SUM(${schema.postViews.totalEngagedSeconds}), 0)::int`,
          googleViews: sql<number>`COALESCE(SUM(${schema.postViews.googleViews}), 0)::int`,
          socialViews: sql<number>`COALESCE(SUM(${schema.postViews.socialViews}), 0)::int`,
        })
        .from(schema.postViews)
        .innerJoin(schema.posts, eq(schema.postViews.postId, schema.posts.id))
        .where(and(gte(schema.postViews.viewDate, startDate), lte(schema.postViews.viewDate, endDate)))
        .groupBy(schema.posts.id)
        .orderBy(desc(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0)`)),
    ),
    limitDb(() => queryDailyPostViews(chartStartDate, endDate)),
    limitDb(() => queryDailyPageViews(chartStartDate, endDate)),
  ]);

  const conversionMap = new Map(ctaPerPostRows.map((c) => [c.targetPostId, c.count]));
  const intentMap = new Map(intentPerPostRows.map((i) => [i.targetPostId, i.count]));
  const seenPostIds = new Set(postRows.map((p) => p.id));
  const attributedOnlyIds = Array.from(
    new Set([...conversionMap.keys(), ...intentMap.keys()].filter((id) => !seenPostIds.has(id))),
  );

  const attributedOnlyMeta =
    attributedOnlyIds.length > 0
      ? await db
          .select({
            id: schema.posts.id,
            title: schema.posts.title,
            slug: schema.posts.slug,
          })
          .from(schema.posts)
          .where(inArray(schema.posts.id, attributedOnlyIds))
      : [];

  const formattedPosts = [
    ...postRows.map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      periodViews: row.periodViews,
      engagedReads: row.engagedReads,
      article50Reads: row.article50Reads,
      inlineImpressions: row.inlineImpressions,
      bottomImpressions: row.bottomImpressions,
      avgEngagedSeconds:
        row.engagedReads > 0 ? Math.round(row.totalEngagedSeconds / row.engagedReads) : 0,
      googleViews: row.googleViews,
      socialViews: row.socialViews,
      conversions: conversionMap.get(row.id) ?? 0,
      intents: intentMap.get(row.id) ?? 0,
    })),
    ...attributedOnlyMeta.map((meta) => ({
      id: meta.id,
      title: meta.title,
      slug: meta.slug,
      periodViews: 0,
      engagedReads: 0,
      article50Reads: 0,
      inlineImpressions: 0,
      bottomImpressions: 0,
      avgEngagedSeconds: 0,
      googleViews: 0,
      socialViews: 0,
      conversions: conversionMap.get(meta.id) ?? 0,
      intents: intentMap.get(meta.id) ?? 0,
    })),
  ];

  const totalPostViews = postTotalRow?.totalViews ?? 0;
  const totalPageViews = pageTotalRow?.totalViews ?? 0;
  const totalEngagedReads = postTotalRow?.engagedReads ?? 0;
  const totalEngagedSeconds = postTotalRow?.totalEngagedSeconds ?? 0;
  const avgEngagedSeconds =
    totalEngagedReads > 0 ? Math.round(totalEngagedSeconds / totalEngagedReads) : 0;

  const response: StatsListDto = {
    period,
    rangeLabel,
    totalViews: totalPostViews,
    totalSiteViews: totalPostViews + totalPageViews,
    totalPageViews,
    totalEngagedReads,
    totalArticle50Reads: postTotalRow?.article50Reads ?? 0,
    totalInlineImpressions: postTotalRow?.inlineImpressions ?? 0,
    totalBottomImpressions: postTotalRow?.bottomImpressions ?? 0,
    avgEngagedSeconds,
    totalConversions: totalConversionRow?.total ?? 0,
    totalIntents: totalIntentRow?.total ?? 0,
    channelBreakdown: {
      google: (postTotalRow?.google ?? 0) + (pageTotalRow?.google ?? 0),
      social: (postTotalRow?.social ?? 0) + (pageTotalRow?.social ?? 0),
    },
    deviceBreakdown: {
      mobile: (postTotalRow?.mobile ?? 0) + (pageTotalRow?.mobile ?? 0),
    },
    pageBreakdown: buildStaticPageBreakdown(pageBreakdownRows),
    posts: formattedPosts,
    overallTrend: mergeDailyTrafficTrends(postTrendRows, pageTrendRows, {
      startDateKey: chartStartDate,
      endDateKey: endDate,
    }),
  };

  if (isCacheablePeriod) {
    await setExpiringCacheItem(cacheKey, response, 60);
  }
  return response;
});
