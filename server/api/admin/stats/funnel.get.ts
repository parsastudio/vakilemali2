import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import {
  CTA_CHANNEL_LABELS,
  CTA_INTENT_ACTION_LABELS,
  CTA_PLACEMENT_LABELS,
} from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { shiftTehranDateKey } from '~/core/statsUtils';
import type { CtaChannel, CtaIntentAction, CtaPlacement } from '~/domain/analytics';
import { type FunnelStatsDto, FunnelStatsQuerySchema } from '~/domain/stats';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const { days } = validateWithSchema(
    FunnelStatsQuerySchema,
    getQuery(event),
    'بازه زمانی انتخاب‌شده نامعتبر است.',
  );
  const daysCount = Number(days);

  const db = getDb();
  const tehranToday = getTehranDateKey(new Date());
  const rangeStart = shiftTehranDateKey(tehranToday, -daysCount);
  const rangeStartTimestamp = new Date(`${rangeStart}T00:00:00+03:30`);

  const [
    ctaByChannelRows,
    ctaByPlacementRows,
    ctaIntentsByActionRows,
    ctaIntentsByPlacementRows,
    topConvertingRawRows,
    topSearchRows,
    zeroSearchRows,
    categoryRows,
    categoryPeriodViewRows,
    inquiryQualityRows,
    topInquiryPostRows,
  ] = await Promise.all([
    db
      .select({
        channel: schema.ctaEvents.channel,
        clicks: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(gte(schema.ctaEvents.eventDate, rangeStart))
      .groupBy(schema.ctaEvents.channel)
      .orderBy(desc(sql`COUNT(*)`)),
    db
      .select({
        placement: schema.ctaEvents.placement,
        clicks: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(gte(schema.ctaEvents.eventDate, rangeStart))
      .groupBy(schema.ctaEvents.placement)
      .orderBy(desc(sql`COUNT(*)`)),
    db
      .select({
        action: schema.ctaIntents.action,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaIntents)
      .where(gte(schema.ctaIntents.eventDate, rangeStart))
      .groupBy(schema.ctaIntents.action)
      .orderBy(desc(sql`COUNT(*)`)),
    db
      .select({
        placement: schema.ctaIntents.placement,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaIntents)
      .where(gte(schema.ctaIntents.eventDate, rangeStart))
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
          gte(schema.ctaEvents.eventDate, rangeStart),
          sql`COALESCE(${schema.ctaEvents.attributedPostId}, ${schema.ctaEvents.postId}) IS NOT NULL`,
        ),
      )
      .groupBy(sql`COALESCE(${schema.ctaEvents.attributedPostId}, ${schema.ctaEvents.postId})`)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(8),
    db
      .select({
        query: schema.searchQueries.query,
        searchCount: sql<number>`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)::int`,
        lastResultCount: sql<number>`MAX(${schema.searchQueries.lastResultCount})::int`,
      })
      .from(schema.searchQueries)
      .where(gte(schema.searchQueries.searchDate, rangeStart))
      .groupBy(schema.searchQueries.query)
      .orderBy(desc(sql`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)`))
      .limit(10),
    db
      .select({
        query: schema.searchQueries.query,
        searchCount: sql<number>`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)::int`,
      })
      .from(schema.searchQueries)
      .where(
        and(
          gte(schema.searchQueries.searchDate, rangeStart),
          eq(schema.searchQueries.lastResultCount, 0),
        ),
      )
      .groupBy(schema.searchQueries.query)
      .orderBy(desc(sql`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)`))
      .limit(10),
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
      .groupBy(schema.terms.id),
    db
      .select({
        termId: schema.postTerms.termId,
        periodViews: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
      })
      .from(schema.postTerms)
      .innerJoin(
        schema.posts,
        and(eq(schema.postTerms.postId, schema.posts.id), eq(schema.posts.status, 'published')),
      )
      .innerJoin(
        schema.postViews,
        and(eq(schema.postViews.postId, schema.posts.id), gte(schema.postViews.viewDate, rangeStart)),
      )
      .groupBy(schema.postTerms.termId),
    db
      .select({
        leadQuality: schema.contactInquiries.leadQuality,
        total: sql<number>`COUNT(*)::int`,
      })
      .from(schema.contactInquiries)
      .where(gte(schema.contactInquiries.createdAt, rangeStartTimestamp))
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
      .where(gte(schema.contactInquiries.createdAt, rangeStartTimestamp))
      .groupBy(schema.posts.id)
      .orderBy(desc(sql`COUNT(*)`))
      .limit(8),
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
            gte(schema.postViews.viewDate, rangeStart),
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
  const intentsByPlacementMap = new Map(
    ctaIntentsByPlacementRows.map((row) => [row.placement as CtaPlacement, row.count]),
  );
  const allPlacementKeys = Array.from(
    new Set([...conversionsByPlacementMap.keys(), ...intentsByPlacementMap.keys()]),
  );

  const placementFunnel = allPlacementKeys
    .map((placement) => ({
      placement,
      label: CTA_PLACEMENT_LABELS[placement],
      intents: intentsByPlacementMap.get(placement) ?? 0,
      conversions: conversionsByPlacementMap.get(placement) ?? 0,
    }))
    .sort((a, b) => b.conversions - a.conversions || b.intents - a.intents);

  const categoryPeriodViewsMap = new Map(
    categoryPeriodViewRows.map((row) => [row.termId, row.periodViews]),
  );

  const categoryPerformance = categoryRows
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      postCount: cat.postCount,
      periodViews: categoryPeriodViewsMap.get(cat.id) ?? 0,
      totalViews: cat.totalViews,
    }))
    .sort((a, b) => b.periodViews - a.periodViews || b.totalViews - a.totalViews)
    .slice(0, 10);

  return {
    days: daysCount,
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
    placementFunnel,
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
    inquiryQuality: {
      total: unratedCount + qualifiedCount + convertedCount + lowQualityCount,
      unrated: unratedCount,
      qualified: qualifiedCount,
      converted: convertedCount,
      lowQuality: lowQualityCount,
    },
    topInquiryPosts: topInquiryPostRows,
    categoryPerformance,
    topSearchQueries: topSearchRows,
    zeroResultQueries: zeroSearchRows,
  } satisfies FunnelStatsDto;
});
