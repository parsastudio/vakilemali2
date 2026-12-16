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

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = getDb();
  const tehranToday = getTehranDateKey(new Date());
  const monthStart = shiftTehranDateKey(tehranToday, -29);
  const twoMonthsStart = shiftTehranDateKey(tehranToday, -60);

  const [
    monthPostDailyRows,
    monthPageDailyRows,
    monthPageRows,
    monthConversionDailyRows,
    [todayIntentsRow],
    [approvedCommentsRow],
    [pendingCommentsRow],
    [newInquiriesRow],
    topAllTimeRows,
    topMonthRows,
    topDayRows,
    pendingCommentRows,
    newInquiryRows,
    publishedDateRows,
  ] = await Promise.all([
    queryDailyPostViews(twoMonthsStart),
    queryDailyPageViews(twoMonthsStart),
    queryPageViewsBreakdown(monthStart),
    db
      .select({
        eventDate: schema.ctaEvents.eventDate,
        conversions: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(gte(schema.ctaEvents.eventDate, twoMonthsStart))
      .groupBy(schema.ctaEvents.eventDate)
      .orderBy(asc(schema.ctaEvents.eventDate)),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.ctaIntents)
      .where(eq(schema.ctaIntents.eventDate, tehranToday)),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.comments)
      .where(eq(schema.comments.status, 'approved')),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.comments)
      .where(eq(schema.comments.status, 'pending')),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.contactInquiries)
      .where(eq(schema.contactInquiries.status, 'new')),
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        views: schema.posts.viewCount,
      })
      .from(schema.posts)
      .where(and(eq(schema.posts.status, 'published'), sql`${schema.posts.viewCount} > 0`))
      .orderBy(desc(schema.posts.viewCount))
      .limit(5),
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
      })
      .from(schema.postViews)
      .innerJoin(schema.posts, eq(schema.postViews.postId, schema.posts.id))
      .where(and(gte(schema.postViews.viewDate, monthStart), eq(schema.posts.status, 'published')))
      .groupBy(schema.posts.id)
      .orderBy(desc(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0)`))
      .limit(5),
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
      })
      .from(schema.postViews)
      .innerJoin(schema.posts, eq(schema.postViews.postId, schema.posts.id))
      .where(and(eq(schema.postViews.viewDate, tehranToday), eq(schema.posts.status, 'published')))
      .groupBy(schema.posts.id)
      .orderBy(desc(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0)`))
      .limit(5),
    db
      .select({
        id: schema.comments.id,
        postId: schema.comments.postId,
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
    db
      .select({
        id: schema.contactInquiries.id,
        name: schema.contactInquiries.name,
        phone: schema.contactInquiries.phone,
        subject: schema.contactInquiries.subject,
        message: schema.contactInquiries.message,
        sourceChannel: schema.contactInquiries.sourceChannel,
        sourcePostTitle: schema.posts.title,
        sourcePostSlug: schema.posts.slug,
        createdAt: schema.contactInquiries.createdAt,
      })
      .from(schema.contactInquiries)
      .leftJoin(schema.posts, eq(schema.contactInquiries.sourcePostId, schema.posts.id))
      .where(eq(schema.contactInquiries.status, 'new'))
      .orderBy(desc(schema.contactInquiries.createdAt))
      .limit(5),
    db
      .select({ createdAt: schema.posts.createdAt })
      .from(schema.posts)
      .where(publishedMainPostWhere()),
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

  return {
    kpis: {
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
      approvedComments: approvedCommentsRow?.total ?? 0,
      pendingComments: pendingCommentsRow?.total ?? 0,
      newInquiries: newInquiriesRow?.total ?? 0,
    },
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
    pendingCommentsList: pendingCommentRows.map((c) => ({
      id: c.id,
      postId: c.postId,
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
      sourcePostTitle: item.sourcePostTitle ?? null,
      sourcePostSlug: item.sourcePostSlug ?? null,
      createdAt: item.createdAt.toISOString(),
    })),
  } satisfies DashboardOverviewDto;
});
