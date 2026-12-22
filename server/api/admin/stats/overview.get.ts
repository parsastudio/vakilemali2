import { and, asc, desc, eq, gte, sql } from 'drizzle-orm';
import { getTehranDateKey } from '~/core/date';
import {
  aggregateJalaliContentTrend,
  buildDailyTrafficAndConversionTrend,
  buildStaticPageBreakdown,
  calculateCompletedPeriodDeltaPercent,
  shiftTehranDateKey,
  summarizeMonthlyTrafficBreakdowns,
} from '~/core/statsUtils';
import type { DashboardOverviewDto } from '~/domain/stats';

interface CachedOverviewAggregates {
  todayViews: number;
  viewsDeltaPercent: number | null;
  viewsMonthDeltaPercent: number | null;
  todayPostViews: number;
  todayPageViews: number;
  todayConversions: number;
  conversionsDeltaPercent: number | null;
  conversionsMonthDeltaPercent: number | null;
  todayIntents: number;
  monthAvgEngagedSeconds: number;
  channelBreakdown: DashboardOverviewDto['channelBreakdown'];
  deviceBreakdown: DashboardOverviewDto['deviceBreakdown'];
  pageBreakdown: DashboardOverviewDto['pageBreakdown'];
  trafficTrend: DashboardOverviewDto['trafficTrend'];
  contentTrend: DashboardOverviewDto['contentTrend'];
  topPosts: DashboardOverviewDto['topPosts'];
}

export default defineEventHandler(async (event) => {
  await requireAdmin(event);
  setResponseHeader(event, 'Cache-Control', CACHE_CONTROL_PRIVATE_NO_STORE);

  const db = getDb();
  const limitDb = createConcurrencyLimiter(3);
  const tehranToday = getTehranDateKey(new Date());
  const monthStart = shiftTehranDateKey(tehranToday, -29);
  const twoMonthsStart = shiftTehranDateKey(tehranToday, -60);
  const aggCacheKey = `stats:overview:agg:${tehranToday}`;

  async function loadOverviewAggregates(): Promise<CachedOverviewAggregates> {
    const cached = await getExpiringCacheItem<CachedOverviewAggregates>(aggCacheKey);
    if (cached) {
      return cached;
    }

    const [
      monthPostDailyRows,
      monthPageDailyRows,
      monthPageRows,
      monthConversionDailyRows,
      [todayIntentsRow],
      topAllTimeRows,
      topMonthRows,
      topDayRows,
      publishedDateRows,
    ] = await Promise.all([
      limitDb(() => queryDailyPostViews(twoMonthsStart)),
      limitDb(() => queryDailyPageViews(twoMonthsStart)),
      limitDb(() => queryPageViewsBreakdown(monthStart)),
      limitDb(() =>
        db
          .select({
            eventDate: schema.ctaEvents.eventDate,
            conversions: sql<number>`COUNT(*)::int`,
          })
          .from(schema.ctaEvents)
          .where(gte(schema.ctaEvents.eventDate, twoMonthsStart))
          .groupBy(schema.ctaEvents.eventDate)
          .orderBy(asc(schema.ctaEvents.eventDate)),
      ),
      limitDb(() =>
        db
          .select({ total: sql<number>`COUNT(*)::int` })
          .from(schema.ctaIntents)
          .where(eq(schema.ctaIntents.eventDate, tehranToday)),
      ),
      limitDb(() =>
        db
          .select({
            id: schema.posts.id,
            title: schema.posts.title,
            slug: schema.posts.slug,
            views: schema.posts.viewCount,
          })
          .from(schema.posts)
          .where(and(publishedPublicWhere(), sql`${schema.posts.viewCount} > 0`))
          .orderBy(desc(schema.posts.viewCount))
          .limit(5),
      ),
      limitDb(() =>
        db
          .select({
            id: schema.posts.id,
            title: schema.posts.title,
            slug: schema.posts.slug,
            views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
          })
          .from(schema.postViews)
          .innerJoin(schema.posts, eq(schema.postViews.postId, schema.posts.id))
          .where(and(gte(schema.postViews.viewDate, monthStart), publishedPublicWhere()))
          .groupBy(schema.posts.id)
          .having(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0) > 0`)
          .orderBy(desc(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0)`))
          .limit(5),
      ),
      limitDb(() =>
        db
          .select({
            id: schema.posts.id,
            title: schema.posts.title,
            slug: schema.posts.slug,
            views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
          })
          .from(schema.postViews)
          .innerJoin(schema.posts, eq(schema.postViews.postId, schema.posts.id))
          .where(and(eq(schema.postViews.viewDate, tehranToday), publishedPublicWhere()))
          .groupBy(schema.posts.id)
          .having(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0) > 0`)
          .orderBy(desc(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0)`))
          .limit(5),
      ),
      limitDb(() =>
        db
          .select({ createdAt: schema.posts.createdAt })
          .from(schema.posts)
          .where(publishedMainPostWhere()),
      ),
    ]);

    const summary = summarizeMonthlyTrafficBreakdowns({
      postDailyRows: monthPostDailyRows,
      pageDailyRows: monthPageDailyRows,
      monthStart,
      tehranToday,
    });

    const todayConversions =
      monthConversionDailyRows.find((row) => row.eventDate === tehranToday)?.conversions ?? 0;

    const twoMonthsDailyViews = [
      ...monthPostDailyRows.map((r) => ({ dateKey: r.viewDate, value: r.views })),
      ...monthPageDailyRows.map((r) => ({ dateKey: r.viewDate, value: r.views })),
    ];
    const twoMonthsDailyConversions = monthConversionDailyRows.map((r) => ({
      dateKey: r.eventDate,
      value: r.conversions,
    }));

    const trafficTrend = buildDailyTrafficAndConversionTrend(
      monthStart,
      tehranToday,
      monthPostDailyRows.filter((r) => r.viewDate >= monthStart),
      monthPageDailyRows.filter((r) => r.viewDate >= monthStart),
      monthConversionDailyRows.filter((r) => r.eventDate >= monthStart),
    );

    const fresh: CachedOverviewAggregates = {
      todayViews: summary.todayViews,
      viewsDeltaPercent: calculateCompletedPeriodDeltaPercent(twoMonthsDailyViews, tehranToday, 7),
      viewsMonthDeltaPercent: calculateCompletedPeriodDeltaPercent(
        twoMonthsDailyViews,
        tehranToday,
        30,
      ),
      todayPostViews: summary.todayPostViews,
      todayPageViews: summary.todayPageViews,
      todayConversions,
      conversionsDeltaPercent: calculateCompletedPeriodDeltaPercent(
        twoMonthsDailyConversions,
        tehranToday,
        7,
      ),
      conversionsMonthDeltaPercent: calculateCompletedPeriodDeltaPercent(
        twoMonthsDailyConversions,
        tehranToday,
        30,
      ),
      todayIntents: todayIntentsRow?.total ?? 0,
      monthAvgEngagedSeconds: summary.monthAvgEngagedSeconds,
      channelBreakdown: summary.channelBreakdown,
      deviceBreakdown: summary.deviceBreakdown,
      pageBreakdown: buildStaticPageBreakdown(monthPageRows),
      trafficTrend,
      contentTrend: aggregateJalaliContentTrend(publishedDateRows.map((p) => p.createdAt)),
      topPosts: {
        day: topDayRows,
        month: topMonthRows,
        allTime: topAllTimeRows,
      },
    };

    await setExpiringCacheItem(aggCacheKey, fresh, 60);
    return fresh;
  }

  const [
    agg,
    [approvedCommentsRow],
    [pendingCommentsRow],
    [newInquiriesRow],
    pendingCommentRows,
    newInquiryRows,
  ] = await Promise.all([
    loadOverviewAggregates(),
    limitDb(() =>
      db
        .select({ total: sql<number>`COUNT(*)::int` })
        .from(schema.comments)
        .where(eq(schema.comments.status, 'approved')),
    ),
    limitDb(() =>
      db
        .select({ total: sql<number>`COUNT(*)::int` })
        .from(schema.comments)
        .where(eq(schema.comments.status, 'pending')),
    ),
    limitDb(() =>
      db
        .select({ total: sql<number>`COUNT(*)::int` })
        .from(schema.contactInquiries)
        .where(eq(schema.contactInquiries.status, 'new')),
    ),
    limitDb(() =>
      db
        .select({
          id: schema.comments.id,
          authorName: schema.comments.authorName,
          content: schema.comments.content,
          createdAt: schema.comments.createdAt,
          postTitle: schema.posts.title,
          postSlug: schema.posts.slug,
        })
        .from(schema.comments)
        .innerJoin(schema.posts, eq(schema.comments.postId, schema.posts.id))
        .where(eq(schema.comments.status, 'pending'))
        .orderBy(desc(schema.comments.createdAt))
        .limit(5),
    ),
    limitDb(() =>
      db
        .select({
          id: schema.contactInquiries.id,
          name: schema.contactInquiries.name,
          phone: schema.contactInquiries.phone,
          subject: schema.contactInquiries.subject,
          message: schema.contactInquiries.message,
          sourceChannel: schema.contactInquiries.sourceChannel,
        })
        .from(schema.contactInquiries)
        .where(eq(schema.contactInquiries.status, 'new'))
        .orderBy(desc(schema.contactInquiries.createdAt))
        .limit(5),
    ),
  ]);

  return {
    kpis: {
      todayViews: agg.todayViews,
      viewsDeltaPercent: agg.viewsDeltaPercent,
      viewsMonthDeltaPercent: agg.viewsMonthDeltaPercent,
      todayPostViews: agg.todayPostViews,
      todayPageViews: agg.todayPageViews,
      todayConversions: agg.todayConversions,
      conversionsDeltaPercent: agg.conversionsDeltaPercent,
      conversionsMonthDeltaPercent: agg.conversionsMonthDeltaPercent,
      todayIntents: agg.todayIntents,
      monthAvgEngagedSeconds: agg.monthAvgEngagedSeconds,
      approvedComments: approvedCommentsRow?.total ?? 0,
      pendingComments: pendingCommentsRow?.total ?? 0,
      newInquiries: newInquiriesRow?.total ?? 0,
    },
    channelBreakdown: agg.channelBreakdown,
    deviceBreakdown: agg.deviceBreakdown,
    pageBreakdown: agg.pageBreakdown,
    trafficTrend: agg.trafficTrend,
    contentTrend: agg.contentTrend,
    topPosts: agg.topPosts,
    pendingCommentsList: pendingCommentRows.map((c) => ({
      id: c.id,
      authorName: c.authorName,
      contentSnippet: c.content.length > 90 ? `${c.content.slice(0, 90)}...` : c.content,
      postTitle: c.postTitle,
      postSlug: c.postSlug,
      createdAt: c.createdAt.toISOString(),
    })),
    newInquiriesList: newInquiryRows.map((item) => ({
      id: item.id,
      name: item.name,
      phone: item.phone,
      subject: item.subject,
      messageSnippet: item.message.length > 100 ? `${item.message.slice(0, 100)}...` : item.message,
      sourceChannel: item.sourceChannel ?? null,
    })),
  } satisfies DashboardOverviewDto;
});
