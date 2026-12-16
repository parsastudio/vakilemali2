import { and, asc, desc, eq, gte, sql } from 'drizzle-orm';
import { STATIC_PAGE_LABELS } from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import {
  aggregateJalaliContentTrend,
  buildDailyTrafficAndConversionTrend,
  calculateCompletedPeriodDeltaPercent,
  shiftTehranDateKey,
} from '~/core/statsUtils';
import type { StaticPageKey } from '~/domain/analytics';
import type { DashboardOverviewDto } from '~/domain/stats';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = getDb();
  const tehranToday = getTehranDateKey(new Date());
  const tehranYesterday = shiftTehranDateKey(tehranToday, -1);
  const monthStart = shiftTehranDateKey(tehranToday, -29);
  const twoMonthsStart = shiftTehranDateKey(tehranToday, -60);

  const [
    [totalPostsRow],
    [totalPostViewsRow],
    [totalPageViewsAllTimeRow],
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
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.posts)
      .where(publishedMainPostWhere()),
    db
      .select({ total: sql<number>`COALESCE(SUM(${schema.posts.viewCount}), 0)::int` })
      .from(schema.posts)
      .where(eq(schema.posts.status, 'published')),
    db
      .select({ total: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int` })
      .from(schema.pageViews),
    db
      .select({
        viewDate: schema.postViews.viewDate,
        views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
        engagedReads: sql<number>`COALESCE(SUM(${schema.postViews.engagedReads}), 0)::int`,
        totalEngagedSeconds: sql<number>`COALESCE(SUM(${schema.postViews.totalEngagedSeconds}), 0)::int`,
        google: sql<number>`COALESCE(SUM(${schema.postViews.googleViews}), 0)::int`,
        social: sql<number>`COALESCE(SUM(${schema.postViews.socialViews}), 0)::int`,
        direct: sql<number>`COALESCE(SUM(${schema.postViews.directViews}), 0)::int`,
        mobile: sql<number>`COALESCE(SUM(${schema.postViews.mobileViews}), 0)::int`,
        desktop: sql<number>`COALESCE(SUM(${schema.postViews.desktopViews}), 0)::int`,
      })
      .from(schema.postViews)
      .where(gte(schema.postViews.viewDate, twoMonthsStart))
      .groupBy(schema.postViews.viewDate)
      .orderBy(asc(schema.postViews.viewDate)),
    db
      .select({
        viewDate: schema.pageViews.viewDate,
        views: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int`,
        google: sql<number>`COALESCE(SUM(${schema.pageViews.googleViews}), 0)::int`,
        social: sql<number>`COALESCE(SUM(${schema.pageViews.socialViews}), 0)::int`,
        direct: sql<number>`COALESCE(SUM(${schema.pageViews.directViews}), 0)::int`,
        mobile: sql<number>`COALESCE(SUM(${schema.pageViews.mobileViews}), 0)::int`,
        desktop: sql<number>`COALESCE(SUM(${schema.pageViews.desktopViews}), 0)::int`,
      })
      .from(schema.pageViews)
      .where(gte(schema.pageViews.viewDate, twoMonthsStart))
      .groupBy(schema.pageViews.viewDate)
      .orderBy(asc(schema.pageViews.viewDate)),
    db
      .select({
        pageKey: schema.pageViews.pageKey,
        views: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int`,
      })
      .from(schema.pageViews)
      .where(gte(schema.pageViews.viewDate, monthStart))
      .groupBy(schema.pageViews.pageKey),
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

  let todayPostViews = 0;
  let yesterdayPostViews = 0;
  let monthEngagedReads = 0;
  let monthTotalSeconds = 0;
  let postGoogle = 0;
  let postSocial = 0;
  let postDirect = 0;
  let postMobile = 0;
  let postDesktop = 0;

  for (const row of monthPostDailyRows) {
    if (row.viewDate === tehranToday) todayPostViews = row.views;
    if (row.viewDate === tehranYesterday) yesterdayPostViews = row.views;
    if (row.viewDate >= monthStart) {
      monthEngagedReads += row.engagedReads;
      monthTotalSeconds += row.totalEngagedSeconds;
      postGoogle += row.google;
      postSocial += row.social;
      postDirect += row.direct;
      postMobile += row.mobile;
      postDesktop += row.desktop;
    }
  }

  let todayPageViews = 0;
  let yesterdayPageViews = 0;
  let pageGoogle = 0;
  let pageSocial = 0;
  let pageDirect = 0;
  let pageMobile = 0;
  let pageDesktop = 0;

  for (const row of monthPageDailyRows) {
    if (row.viewDate === tehranToday) todayPageViews = row.views;
    if (row.viewDate === tehranYesterday) yesterdayPageViews = row.views;
    if (row.viewDate >= monthStart) {
      pageGoogle += row.google;
      pageSocial += row.social;
      pageDirect += row.direct;
      pageMobile += row.mobile;
      pageDesktop += row.desktop;
    }
  }

  const todayViews = todayPostViews + todayPageViews;
  const yesterdayViews = yesterdayPostViews + yesterdayPageViews;

  let todayConversions = 0;
  let yesterdayConversions = 0;
  for (const row of monthConversionDailyRows) {
    if (row.eventDate === tehranToday) todayConversions = row.conversions;
    if (row.eventDate === tehranYesterday) yesterdayConversions = row.conversions;
  }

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
      totalPosts: totalPostsRow?.total ?? 0,
      todayViews,
      yesterdayViews,
      viewsDeltaPercent: calculateCompletedPeriodDeltaPercent(twoMonthsDailyViews, tehranToday, 7),
      viewsMonthDeltaPercent: calculateCompletedPeriodDeltaPercent(
        twoMonthsDailyViews,
        tehranToday,
        30,
      ),
      todayPostViews,
      todayPageViews,
      totalViews: (totalPostViewsRow?.total ?? 0) + (totalPageViewsAllTimeRow?.total ?? 0),
      todayConversions,
      yesterdayConversions,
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
      monthAvgEngagedSeconds:
        monthEngagedReads > 0 ? Math.round(monthTotalSeconds / monthEngagedReads) : 0,
      approvedComments: approvedCommentsRow?.total ?? 0,
      pendingComments: pendingCommentsRow?.total ?? 0,
      newInquiries: newInquiriesRow?.total ?? 0,
    },
    channelBreakdown: {
      google: postGoogle + pageGoogle,
      social: postSocial + pageSocial,
      direct: postDirect + pageDirect,
    },
    deviceBreakdown: {
      mobile: postMobile + pageMobile,
      desktop: postDesktop + pageDesktop,
    },
    pageBreakdown: (Object.keys(STATIC_PAGE_LABELS) as StaticPageKey[]).map((key) => ({
      pageKey: key,
      label: STATIC_PAGE_LABELS[key],
      views: monthPageRows.find((r) => r.pageKey === key)?.views ?? 0,
    })),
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
