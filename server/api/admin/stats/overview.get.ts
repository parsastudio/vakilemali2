import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import {
  CTA_CHANNEL_LABELS,
  CTA_INTENT_ACTION_LABELS,
  CTA_PLACEMENT_LABELS,
  STATIC_PAGE_LABELS,
} from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { aggregateJalaliContentTrend, shiftTehranDateKey } from '~/core/statsUtils';
import type {
  CtaChannel,
  CtaIntentAction,
  CtaPlacement,
  StaticPageKey,
} from '~/domain/analytics';
import type { DashboardOverviewDto } from '~/domain/stats';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = getDb();
  const tehranToday = getTehranDateKey(new Date());
  const monthStart = shiftTehranDateKey(tehranToday, -30);
  const monthStartTimestamp = new Date(`${monthStart}T00:00:00+03:30`);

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
    ctaByChannelRows,
    ctaByPlacementRows,
    ctaIntentsByActionRows,
    ctaIntentsByPlacementRows,
    topConvertingRawRows,
    topSearchRows,
    zeroSearchRows,
    [approvedCommentsRow],
    [pendingCommentsRow],
    mainPostDates,
    categoryRows,
    topAllTimeRows,
    topMonthRows,
    topDayRows,
    recentCommentRows,
    inquiryQualityRows,
    topInquiryPostRows,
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
      .select({
        channel: schema.ctaEvents.channel,
        clicks: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(gte(schema.ctaEvents.eventDate, monthStart))
      .groupBy(schema.ctaEvents.channel)
      .orderBy(desc(sql`COUNT(*)`)),
    db
      .select({
        placement: schema.ctaEvents.placement,
        clicks: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(gte(schema.ctaEvents.eventDate, monthStart))
      .groupBy(schema.ctaEvents.placement)
      .orderBy(desc(sql`COUNT(*)`)),
    db
      .select({
        action: schema.ctaIntents.action,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaIntents)
      .where(gte(schema.ctaIntents.eventDate, monthStart))
      .groupBy(schema.ctaIntents.action)
      .orderBy(desc(sql`COUNT(*)`)),
    db
      .select({
        placement: schema.ctaIntents.placement,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaIntents)
      .where(gte(schema.ctaIntents.eventDate, monthStart))
      .groupBy(schema.ctaIntents.placement)
      .orderBy(desc(sql`COUNT(*)`)),
    db
      .select({
        targetPostId: sql<number>`COALESCE(${schema.ctaEvents.attributedPostId}, ${schema.ctaEvents.postId})::int`,
        conversions: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(
        and(
          gte(schema.ctaEvents.eventDate, monthStart),
          sql`COALESCE(${schema.ctaEvents.attributedPostId}, ${schema.ctaEvents.postId}) IS NOT NULL`,
        ),
      )
      .groupBy(sql`COALESCE(${schema.ctaEvents.attributedPostId}, ${schema.ctaEvents.postId})`)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(5),
    db
      .select({
        query: schema.searchQueries.query,
        searchCount: sql<number>`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)::int`,
      })
      .from(schema.searchQueries)
      .where(gte(schema.searchQueries.searchDate, monthStart))
      .groupBy(schema.searchQueries.query)
      .orderBy(desc(sql`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)`))
      .limit(8),
    db
      .select({
        query: schema.searchQueries.query,
        searchCount: sql<number>`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)::int`,
      })
      .from(schema.searchQueries)
      .where(and(gte(schema.searchQueries.searchDate, monthStart), eq(schema.searchQueries.lastResultCount, 0)))
      .groupBy(schema.searchQueries.query)
      .orderBy(desc(sql`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)`))
      .limit(8),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.comments)
      .where(eq(schema.comments.status, 'approved')),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.comments)
      .where(eq(schema.comments.status, 'pending')),
    db
      .select({ createdAt: schema.posts.createdAt })
      .from(schema.posts)
      .where(publishedMainPostWhere()),
    db
      .select({
        id: schema.terms.id,
        name: schema.terms.name,
        postCount: sql<number>`COUNT(${schema.posts.id})::int`,
        totalViews: sql<number>`COALESCE(SUM(${schema.posts.viewCount}), 0)::int`,
      })
      .from(schema.terms)
      .leftJoin(schema.postTerms, eq(schema.terms.id, schema.postTerms.termId))
      .leftJoin(
        schema.posts,
        and(eq(schema.postTerms.postId, schema.posts.id), eq(schema.posts.status, 'published')),
      )
      .groupBy(schema.terms.id)
      .orderBy(desc(sql`COALESCE(SUM(${schema.posts.viewCount}), 0)`))
      .limit(6),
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
        authorName: schema.comments.authorName,
        content: schema.comments.content,
        postTitle: schema.posts.title,
        postSlug: schema.posts.slug,
      })
      .from(schema.comments)
      .innerJoin(schema.posts, eq(schema.comments.postId, schema.posts.id))
      .where(eq(schema.comments.status, 'approved'))
      .orderBy(desc(schema.comments.createdAt))
      .limit(3),
    db
      .select({
        leadQuality: schema.contactInquiries.leadQuality,
        total: sql<number>`COUNT(*)::int`,
      })
      .from(schema.contactInquiries)
      .where(gte(schema.contactInquiries.createdAt, monthStartTimestamp))
      .groupBy(schema.contactInquiries.leadQuality),
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        totalInquiries: sql<number>`COUNT(*)::int`,
        qualifiedInquiries: sql<number>`COUNT(*) FILTER (WHERE ${schema.contactInquiries.leadQuality} = 'qualified')::int`,
        convertedInquiries: sql<number>`COUNT(*) FILTER (WHERE ${schema.contactInquiries.leadQuality} = 'converted')::int`,
        lowQualityInquiries: sql<number>`COUNT(*) FILTER (WHERE ${schema.contactInquiries.leadQuality} = 'low_quality')::int`,
      })
      .from(schema.contactInquiries)
      .innerJoin(schema.posts, eq(schema.contactInquiries.sourcePostId, schema.posts.id))
      .where(gte(schema.contactInquiries.createdAt, monthStartTimestamp))
      .groupBy(schema.posts.id)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(5),
  ]);

  const convertingPostIds = topConvertingRawRows.map((r) => r.targetPostId);
  const convertingPostDetailsMap = new Map<
    number,
    { title: string; slug: string; views: number; avgEngagedSeconds: number }
  >();

  if (convertingPostIds.length > 0) {
    const [postMetaRows, postStatRows] = await Promise.all([
      db
        .select({
          id: schema.posts.id,
          title: schema.posts.title,
          slug: schema.posts.slug,
        })
        .from(schema.posts)
        .where(inArray(schema.posts.id, convertingPostIds)),
      db
        .select({
          postId: schema.postViews.postId,
          views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
          engagedReads: sql<number>`COALESCE(SUM(${schema.postViews.engagedReads}), 0)::int`,
          totalEngagedSeconds: sql<number>`COALESCE(SUM(${schema.postViews.totalEngagedSeconds}), 0)::int`,
        })
        .from(schema.postViews)
        .where(
          and(
            inArray(schema.postViews.postId, convertingPostIds),
            gte(schema.postViews.viewDate, monthStart),
          ),
        )
        .groupBy(schema.postViews.postId),
    ]);

    const statByPostId = new Map(postStatRows.map((s) => [s.postId, s]));
    for (const meta of postMetaRows) {
      const s = statByPostId.get(meta.id);
      const avgSec =
        s && s.engagedReads > 0 ? Math.round(s.totalEngagedSeconds / s.engagedReads) : 0;
      convertingPostDetailsMap.set(meta.id, {
        title: meta.title,
        slug: meta.slug,
        views: s?.views ?? 0,
        avgEngagedSeconds: avgSec,
      });
    }
  }

  const qualityCountMap = new Map(inquiryQualityRows.map((r) => [r.leadQuality, r.total]));
  const unratedCount = qualityCountMap.get('unrated') ?? 0;
  const qualifiedCount = qualityCountMap.get('qualified') ?? 0;
  const convertedCount = qualityCountMap.get('converted') ?? 0;
  const lowQualityCount = qualityCountMap.get('low_quality') ?? 0;

  const conversionsByPlacementMap = new Map(
    ctaByPlacementRows.map((row) => [row.placement as CtaPlacement, row.clicks]),
  );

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
    ctaByChannel: ctaByChannelRows.map((row) => ({
      channel: row.channel as CtaChannel,
      label: CTA_CHANNEL_LABELS[row.channel as CtaChannel],
      clicks: row.clicks,
    })),
    ctaByPlacement: ctaByPlacementRows.map((row) => ({
      placement: row.placement as CtaPlacement,
      label: CTA_PLACEMENT_LABELS[row.placement as CtaPlacement],
      clicks: row.clicks,
    })),
    ctaIntentsByAction: ctaIntentsByActionRows.map((row) => ({
      action: row.action as CtaIntentAction,
      label: CTA_INTENT_ACTION_LABELS[row.action as CtaIntentAction],
      count: row.count,
    })),
    ctaIntentsByPlacement: ctaIntentsByPlacementRows.map((row) => {
      const placement = row.placement as CtaPlacement;
      return {
        placement,
        label: CTA_PLACEMENT_LABELS[placement],
        intents: row.count,
        conversions: conversionsByPlacementMap.get(placement) ?? 0,
      };
    }),
    topConvertingPosts: topConvertingRawRows
      .map((row) => {
        const meta = convertingPostDetailsMap.get(row.targetPostId);
        if (!meta) return null;
        return {
          id: row.targetPostId,
          title: meta.title,
          slug: meta.slug,
          views: meta.views,
          conversions: row.conversions,
          avgEngagedSeconds: meta.avgEngagedSeconds,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null),
    topSearchQueries: topSearchRows,
    zeroResultQueries: zeroSearchRows,
    contentTrend: aggregateJalaliContentTrend(mainPostDates.map((r) => r.createdAt)),
    categoryPerformance: categoryRows.map((cat) => ({
      id: cat.id,
      name: cat.name,
      postCount: cat.postCount,
      totalViews: cat.totalViews,
    })),
    inquiryQuality: {
      total: unratedCount + qualifiedCount + convertedCount + lowQualityCount,
      unrated: unratedCount,
      qualified: qualifiedCount,
      converted: convertedCount,
      lowQuality: lowQualityCount,
    },
    topInquiryPosts: topInquiryPostRows,
    topPosts: {
      day: topDayRows,
      month: topMonthRows,
      allTime: topAllTimeRows,
    },
    recentComments: recentCommentRows.map((c) => ({
      id: c.id,
      authorName: c.authorName,
      contentSnippet: c.content.length > 75 ? `${c.content.slice(0, 75)}...` : c.content,
      postTitle: c.postTitle,
      postSlug: c.postSlug,
    })),
  } satisfies DashboardOverviewDto;
});
