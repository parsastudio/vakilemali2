import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm';
import { STATIC_PAGE_LABELS } from '~/core/analyticsUtils';
import { normalizeInput } from '~/core/normalize';
import { mergeDailyTrafficTrends, resolveStatsDateRange } from '~/core/statsUtils';
import type { StaticPageKey } from '~/domain/analytics';
import { StatsListDtoSchema, StatsListQuerySchema } from '~/domain/stats';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawQuery = getQuery(event);
  const parsed = StatsListQuerySchema.safeParse({
    period: rawQuery.period,
    startDate: typeof rawQuery.startDate === 'string' ? normalizeInput(rawQuery.startDate) : '',
    endDate: typeof rawQuery.endDate === 'string' ? normalizeInput(rawQuery.endDate) : '',
  });

  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'پارامترهای فیلتر آمار نامعتبر است.' });
  }

  const { period, startDate: jStart, endDate: jEnd } = parsed.data;
  const { startDate, endDate, chartStartDate, rangeLabel } = resolveStatsDateRange(
    period,
    jStart,
    jEnd,
  );

  const db = getDb();

  const [
    [postTotalRow],
    [pageTotalRow],
    pageBreakdownRows,
    [totalConversionRow],
    ctaPerPostRows,
    postRows,
    postTrendRows,
    pageTrendRows,
  ] = await Promise.all([
    db
      .select({
        totalViews: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
        google: sql<number>`COALESCE(SUM(${schema.postViews.googleViews}), 0)::int`,
        social: sql<number>`COALESCE(SUM(${schema.postViews.socialViews}), 0)::int`,
        direct: sql<number>`COALESCE(SUM(${schema.postViews.directViews}), 0)::int`,
        mobile: sql<number>`COALESCE(SUM(${schema.postViews.mobileViews}), 0)::int`,
        desktop: sql<number>`COALESCE(SUM(${schema.postViews.desktopViews}), 0)::int`,
      })
      .from(schema.postViews)
      .where(and(gte(schema.postViews.viewDate, startDate), lte(schema.postViews.viewDate, endDate))),
    db
      .select({
        totalViews: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int`,
        google: sql<number>`COALESCE(SUM(${schema.pageViews.googleViews}), 0)::int`,
        social: sql<number>`COALESCE(SUM(${schema.pageViews.socialViews}), 0)::int`,
        direct: sql<number>`COALESCE(SUM(${schema.pageViews.directViews}), 0)::int`,
        mobile: sql<number>`COALESCE(SUM(${schema.pageViews.mobileViews}), 0)::int`,
        desktop: sql<number>`COALESCE(SUM(${schema.pageViews.desktopViews}), 0)::int`,
      })
      .from(schema.pageViews)
      .where(and(gte(schema.pageViews.viewDate, startDate), lte(schema.pageViews.viewDate, endDate))),
    db
      .select({
        pageKey: schema.pageViews.pageKey,
        views: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int`,
      })
      .from(schema.pageViews)
      .where(and(gte(schema.pageViews.viewDate, startDate), lte(schema.pageViews.viewDate, endDate)))
      .groupBy(schema.pageViews.pageKey),
    db
      .select({
        total: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(and(gte(schema.ctaEvents.eventDate, startDate), lte(schema.ctaEvents.eventDate, endDate))),
    db
      .select({
        targetPostId: sql<number>`COALESCE(${schema.ctaEvents.attributedPostId}, ${schema.ctaEvents.postId})::int`,
        conversions: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(
        and(
          gte(schema.ctaEvents.eventDate, startDate),
          lte(schema.ctaEvents.eventDate, endDate),
          sql`COALESCE(${schema.ctaEvents.attributedPostId}, ${schema.ctaEvents.postId}) IS NOT NULL`,
        ),
      )
      .groupBy(sql`COALESCE(${schema.ctaEvents.attributedPostId}, ${schema.ctaEvents.postId})`),
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        periodViews: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
        engagedReads: sql<number>`COALESCE(SUM(${schema.postViews.engagedReads}), 0)::int`,
        totalEngagedSeconds: sql<number>`COALESCE(SUM(${schema.postViews.totalEngagedSeconds}), 0)::int`,
        googleViews: sql<number>`COALESCE(SUM(${schema.postViews.googleViews}), 0)::int`,
        socialViews: sql<number>`COALESCE(SUM(${schema.postViews.socialViews}), 0)::int`,
      })
      .from(schema.postViews)
      .innerJoin(schema.posts, eq(schema.postViews.postId, schema.posts.id))
      .where(and(gte(schema.postViews.viewDate, startDate), lte(schema.postViews.viewDate, endDate)))
      .groupBy(schema.posts.id)
      .orderBy(desc(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0)`)),
    db
      .select({
        viewDate: schema.postViews.viewDate,
        views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
      })
      .from(schema.postViews)
      .where(and(gte(schema.postViews.viewDate, chartStartDate), lte(schema.postViews.viewDate, endDate)))
      .groupBy(schema.postViews.viewDate)
      .orderBy(asc(schema.postViews.viewDate)),
    db
      .select({
        viewDate: schema.pageViews.viewDate,
        views: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int`,
      })
      .from(schema.pageViews)
      .where(and(gte(schema.pageViews.viewDate, chartStartDate), lte(schema.pageViews.viewDate, endDate)))
      .groupBy(schema.pageViews.viewDate)
      .orderBy(asc(schema.pageViews.viewDate)),
  ]);

  const conversionMap = new Map(ctaPerPostRows.map((c) => [c.targetPostId, c.conversions]));

  const formattedPosts = postRows.map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    periodViews: row.periodViews,
    engagedReads: row.engagedReads,
    avgEngagedSeconds:
      row.engagedReads > 0 ? Math.round(row.totalEngagedSeconds / row.engagedReads) : 0,
    googleViews: row.googleViews,
    socialViews: row.socialViews,
    conversions: conversionMap.get(row.id) ?? 0,
  }));

  const totalPostViews = postTotalRow?.totalViews ?? 0;
  const totalPageViews = pageTotalRow?.totalViews ?? 0;

  return StatsListDtoSchema.parse({
    period,
    rangeLabel,
    totalViews: totalPostViews,
    totalSiteViews: totalPostViews + totalPageViews,
    totalPageViews,
    totalConversions: totalConversionRow?.total ?? 0,
    channelBreakdown: {
      google: (postTotalRow?.google ?? 0) + (pageTotalRow?.google ?? 0),
      social: (postTotalRow?.social ?? 0) + (pageTotalRow?.social ?? 0),
      direct: (postTotalRow?.direct ?? 0) + (pageTotalRow?.direct ?? 0),
    },
    deviceBreakdown: {
      mobile: (postTotalRow?.mobile ?? 0) + (pageTotalRow?.mobile ?? 0),
      desktop: (postTotalRow?.desktop ?? 0) + (pageTotalRow?.desktop ?? 0),
    },
    pageBreakdown: (Object.keys(STATIC_PAGE_LABELS) as StaticPageKey[]).map((key) => ({
      pageKey: key,
      label: STATIC_PAGE_LABELS[key],
      views: pageBreakdownRows.find((r) => r.pageKey === key)?.views ?? 0,
    })),
    topPost: formattedPosts[0] ?? null,
    posts: formattedPosts,
    overallTrend: mergeDailyTrafficTrends(postTrendRows, pageTrendRows),
  });
});
