import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { STATIC_PAGE_LABELS } from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { aggregateJalaliContentTrend, shiftTehranDateKey } from '~/core/statsUtils';
import type { StaticPageKey } from '~/domain/analytics';
import type { DashboardOverviewDto } from '~/domain/stats';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = getDb();
  const tehranToday = getTehranDateKey(new Date());
  const monthStart = shiftTehranDateKey(tehranToday, -30);

  const [
    [totalPostsRow],
    [totalPostViewsRow],
    [totalPageViewsAllTimeRow],
    [todayPostViewsRow],
    [todayPageViewsRow],
    [todayConversionsRow],
    [todayIntentsRow],
    [monthPostAggregateRow],
    [monthPageAggregateRow],
    monthPageRows,
    [approvedCommentsRow],
    [pendingCommentsRow],
    [newInquiriesRow],
    mainPostDates,
    topAllTimeRows,
    topMonthRows,
    topDayRows,
    pendingCommentRows,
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
      .select({ total: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int` })
      .from(schema.postViews)
      .where(eq(schema.postViews.viewDate, tehranToday)),
    db
      .select({ total: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int` })
      .from(schema.pageViews)
      .where(eq(schema.pageViews.viewDate, tehranToday)),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.ctaEvents)
      .where(eq(schema.ctaEvents.eventDate, tehranToday)),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.ctaIntents)
      .where(eq(schema.ctaIntents.eventDate, tehranToday)),
    db
      .select({
        engagedReads: sql<number>`COALESCE(SUM(${schema.postViews.engagedReads}), 0)::int`,
        totalEngagedSeconds: sql<number>`COALESCE(SUM(${schema.postViews.totalEngagedSeconds}), 0)::int`,
        google: sql<number>`COALESCE(SUM(${schema.postViews.googleViews}), 0)::int`,
        social: sql<number>`COALESCE(SUM(${schema.postViews.socialViews}), 0)::int`,
        direct: sql<number>`COALESCE(SUM(${schema.postViews.directViews}), 0)::int`,
        mobile: sql<number>`COALESCE(SUM(${schema.postViews.mobileViews}), 0)::int`,
        desktop: sql<number>`COALESCE(SUM(${schema.postViews.desktopViews}), 0)::int`,
      })
      .from(schema.postViews)
      .where(gte(schema.postViews.viewDate, monthStart)),
    db
      .select({
        google: sql<number>`COALESCE(SUM(${schema.pageViews.googleViews}), 0)::int`,
        social: sql<number>`COALESCE(SUM(${schema.pageViews.socialViews}), 0)::int`,
        direct: sql<number>`COALESCE(SUM(${schema.pageViews.directViews}), 0)::int`,
        mobile: sql<number>`COALESCE(SUM(${schema.pageViews.mobileViews}), 0)::int`,
        desktop: sql<number>`COALESCE(SUM(${schema.pageViews.desktopViews}), 0)::int`,
      })
      .from(schema.pageViews)
      .where(gte(schema.pageViews.viewDate, monthStart)),
    db
      .select({
        pageKey: schema.pageViews.pageKey,
        views: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int`,
      })
      .from(schema.pageViews)
      .where(gte(schema.pageViews.viewDate, monthStart))
      .groupBy(schema.pageViews.pageKey),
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
      .select({ createdAt: schema.posts.createdAt })
      .from(schema.posts)
      .where(publishedMainPostWhere()),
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
  ]);

  const todayPostViews = todayPostViewsRow?.total ?? 0;
  const todayPageViews = todayPageViewsRow?.total ?? 0;
  const monthEngagedReads = monthPostAggregateRow?.engagedReads ?? 0;
  const monthTotalSeconds = monthPostAggregateRow?.totalEngagedSeconds ?? 0;

  return {
    kpis: {
      totalPosts: totalPostsRow?.total ?? 0,
      todayViews: todayPostViews + todayPageViews,
      todayPostViews,
      todayPageViews,
      totalViews: (totalPostViewsRow?.total ?? 0) + (totalPageViewsAllTimeRow?.total ?? 0),
      todayConversions: todayConversionsRow?.total ?? 0,
      todayIntents: todayIntentsRow?.total ?? 0,
      monthAvgEngagedSeconds:
        monthEngagedReads > 0 ? Math.round(monthTotalSeconds / monthEngagedReads) : 0,
      approvedComments: approvedCommentsRow?.total ?? 0,
      pendingComments: pendingCommentsRow?.total ?? 0,
      newInquiries: newInquiriesRow?.total ?? 0,
    },
    channelBreakdown: {
      google: (monthPostAggregateRow?.google ?? 0) + (monthPageAggregateRow?.google ?? 0),
      social: (monthPostAggregateRow?.social ?? 0) + (monthPageAggregateRow?.social ?? 0),
      direct: (monthPostAggregateRow?.direct ?? 0) + (monthPageAggregateRow?.direct ?? 0),
    },
    deviceBreakdown: {
      mobile: (monthPostAggregateRow?.mobile ?? 0) + (monthPageAggregateRow?.mobile ?? 0),
      desktop: (monthPostAggregateRow?.desktop ?? 0) + (monthPageAggregateRow?.desktop ?? 0),
    },
    pageBreakdown: (Object.keys(STATIC_PAGE_LABELS) as StaticPageKey[]).map((key) => ({
      pageKey: key,
      label: STATIC_PAGE_LABELS[key],
      views: monthPageRows.find((r) => r.pageKey === key)?.views ?? 0,
    })),
    contentTrend: aggregateJalaliContentTrend(mainPostDates.map((r) => r.createdAt)),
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
  } satisfies DashboardOverviewDto;
});
