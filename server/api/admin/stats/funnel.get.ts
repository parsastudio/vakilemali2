import { and, desc, eq, gte, inArray, isNotNull, sql } from 'drizzle-orm';
import {
  CTA_CHANNEL_LABELS,
  CTA_INTENT_ACTION_LABELS,
  CTA_PLACEMENT_LABELS,
  CTA_VARIANT_LABELS,
  DEVICE_TYPE_LABELS,
} from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { shiftTehranDateKey } from '~/core/statsUtils';
import type {
  AnalyticsDevice,
  CtaChannel,
  CtaIntentAction,
  CtaPlacement,
  CtaVariant,
} from '~/domain/analytics';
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

  function querySearchTerms(zeroResultOnly: boolean) {
    const conditions = [gte(schema.searchQueries.searchDate, rangeStart)];
    if (zeroResultOnly) {
      conditions.push(eq(schema.searchQueries.lastResultCount, 0));
    }
    return db
      .select({
        query: schema.searchQueries.query,
        searchCount: sql<number>`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)::int`,
        lastResultCount: sql<number>`MAX(${schema.searchQueries.lastResultCount})::int`,
      })
      .from(schema.searchQueries)
      .where(and(...conditions))
      .groupBy(schema.searchQueries.query)
      .orderBy(desc(sql`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)`))
      .limit(10);
  }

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
    [articleViewTotalsRow],
    [pageDeviceTotalsRow],
    [articleAttributedCountsRow],
    deviceEventRows,
    deviceIntentRows,
    [sessionIntentRow],
    [sessionEventRow],
    [sessionInquiryRow],
    variantIntentRows,
    variantEventRows,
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
    queryAttributedPostCounts('ctaEvents', rangeStart, undefined, 8),
    querySearchTerms(false),
    querySearchTerms(true).then((rows) =>
      rows.map(({ query, searchCount }) => ({ query, searchCount })),
    ),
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
    db
      .select({
        views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
        engagedReads: sql<number>`COALESCE(SUM(${schema.postViews.engagedReads}), 0)::int`,
        totalEngagedSeconds: sql<number>`COALESCE(SUM(${schema.postViews.totalEngagedSeconds}), 0)::int`,
        article50Reads: sql<number>`COALESCE(SUM(${schema.postViews.article50Reads}), 0)::int`,
        inlineImpressions: sql<number>`COALESCE(SUM(${schema.postViews.inlineImpressions}), 0)::int`,
        bottomImpressions: sql<number>`COALESCE(SUM(${schema.postViews.bottomImpressions}), 0)::int`,
        mobileViews: sql<number>`COALESCE(SUM(${schema.postViews.mobileViews}), 0)::int`,
        desktopViews: sql<number>`COALESCE(SUM(${schema.postViews.desktopViews}), 0)::int`,
      })
      .from(schema.postViews)
      .where(gte(schema.postViews.viewDate, rangeStart)),
    db
      .select({
        mobileViews: sql<number>`COALESCE(SUM(${schema.pageViews.mobileViews}), 0)::int`,
        desktopViews: sql<number>`COALESCE(SUM(${schema.pageViews.desktopViews}), 0)::int`,
      })
      .from(schema.pageViews)
      .where(gte(schema.pageViews.viewDate, rangeStart)),
    db
      .select({
        articleIntents: sql<number>`(
          SELECT COUNT(*)::int
          FROM cta_intents
          WHERE event_date >= ${rangeStart}
            AND COALESCE(attributed_post_id, post_id) IS NOT NULL
        )`,
        articleConversions: sql<number>`(
          SELECT COUNT(*)::int
          FROM cta_events
          WHERE event_date >= ${rangeStart}
            AND COALESCE(attributed_post_id, post_id) IS NOT NULL
        )`,
      })
      .from(sql`(SELECT 1) AS _one`),
    db
      .select({
        deviceType: schema.ctaEvents.deviceType,
        channel: schema.ctaEvents.channel,
        clicks: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(gte(schema.ctaEvents.eventDate, rangeStart))
      .groupBy(schema.ctaEvents.deviceType, schema.ctaEvents.channel),
    db
      .select({
        deviceType: schema.ctaIntents.deviceType,
        action: schema.ctaIntents.action,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaIntents)
      .where(gte(schema.ctaIntents.eventDate, rangeStart))
      .groupBy(schema.ctaIntents.deviceType, schema.ctaIntents.action),
    db
      .select({
        intentSessions: sql<number>`COUNT(DISTINCT ${schema.ctaIntents.sessionId})::int`,
        modalOpenSessions: sql<number>`COUNT(DISTINCT ${schema.ctaIntents.sessionId}) FILTER (WHERE ${schema.ctaIntents.action} = 'modal_open')::int`,
        formStartSessions: sql<number>`COUNT(DISTINCT ${schema.ctaIntents.sessionId}) FILTER (WHERE ${schema.ctaIntents.action} = 'form_start')::int`,
        contactLinkSessions: sql<number>`COUNT(DISTINCT ${schema.ctaIntents.sessionId}) FILTER (WHERE ${schema.ctaIntents.action} = 'contact_link_click')::int`,
      })
      .from(schema.ctaIntents)
      .where(and(gte(schema.ctaIntents.eventDate, rangeStart), isNotNull(schema.ctaIntents.sessionId))),
    db
      .select({
        convertingSessions: sql<number>`COUNT(DISTINCT ${schema.ctaEvents.sessionId})::int`,
      })
      .from(schema.ctaEvents)
      .where(and(gte(schema.ctaEvents.eventDate, rangeStart), isNotNull(schema.ctaEvents.sessionId))),
    db
      .select({
        inquirySessions: sql<number>`COUNT(DISTINCT ${schema.contactInquiries.sessionId})::int`,
      })
      .from(schema.contactInquiries)
      .where(
        and(
          gte(schema.contactInquiries.createdAt, rangeStartTimestamp),
          isNotNull(schema.contactInquiries.sessionId),
        ),
      ),
    db
      .select({
        variant: schema.ctaIntents.ctaVariant,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaIntents)
      .where(and(gte(schema.ctaIntents.eventDate, rangeStart), isNotNull(schema.ctaIntents.ctaVariant)))
      .groupBy(schema.ctaIntents.ctaVariant),
    db
      .select({
        variant: schema.ctaEvents.ctaVariant,
        clicks: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(and(gte(schema.ctaEvents.eventDate, rangeStart), isNotNull(schema.ctaEvents.ctaVariant)))
      .groupBy(schema.ctaEvents.ctaVariant),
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

  const articleViewsTotal = articleViewTotalsRow?.views ?? 0;
  const articleEngagedReads = articleViewTotalsRow?.engagedReads ?? 0;
  const articleTotalSeconds = articleViewTotalsRow?.totalEngagedSeconds ?? 0;
  const articleFunnel = {
    views: articleViewsTotal,
    engagedReads: articleEngagedReads,
    article50Reads: articleViewTotalsRow?.article50Reads ?? 0,
    inlineImpressions: articleViewTotalsRow?.inlineImpressions ?? 0,
    bottomImpressions: articleViewTotalsRow?.bottomImpressions ?? 0,
    intents: articleAttributedCountsRow?.articleIntents ?? 0,
    conversions: articleAttributedCountsRow?.articleConversions ?? 0,
    avgEngagedSeconds:
      articleEngagedReads > 0 ? Math.round(articleTotalSeconds / articleEngagedReads) : 0,
  };

  const deviceFunnel = (['mobile', 'desktop'] as const satisfies readonly AnalyticsDevice[]).map(
    (device) => {
      const views =
        device === 'mobile'
          ? (articleViewTotalsRow?.mobileViews ?? 0) + (pageDeviceTotalsRow?.mobileViews ?? 0)
          : (articleViewTotalsRow?.desktopViews ?? 0) + (pageDeviceTotalsRow?.desktopViews ?? 0);

      let phoneReveals = 0;
      let modalOpens = 0;
      let formStarts = 0;
      let totalIntents = 0;
      for (const row of deviceIntentRows) {
        if (row.deviceType !== device) continue;
        totalIntents += row.count;
        if (row.action === 'phone_reveal') phoneReveals += row.count;
        if (row.action === 'modal_open') modalOpens += row.count;
        if (row.action === 'form_start') formStarts += row.count;
      }

      let phoneClicks = 0;
      let contactFormSubmits = 0;
      let eitaaClicks = 0;
      let whatsappClicks = 0;
      let totalConversions = 0;
      for (const row of deviceEventRows) {
        if (row.deviceType !== device) continue;
        totalConversions += row.clicks;
        if (row.channel === 'phone') phoneClicks += row.clicks;
        if (row.channel === 'contact_form') contactFormSubmits += row.clicks;
        if (row.channel === 'eitaa') eitaaClicks += row.clicks;
        if (row.channel === 'whatsapp') whatsappClicks += row.clicks;
      }

      return {
        deviceType: device,
        label: DEVICE_TYPE_LABELS[device],
        views,
        phoneReveals,
        phoneClicks,
        modalOpens,
        formStarts,
        contactFormSubmits,
        eitaaClicks,
        whatsappClicks,
        totalIntents,
        totalConversions,
      };
    },
  );

  const sessionFunnel = {
    intentSessions: sessionIntentRow?.intentSessions ?? 0,
    convertingSessions: sessionEventRow?.convertingSessions ?? 0,
    inquirySessions: sessionInquiryRow?.inquirySessions ?? 0,
    modalOpenSessions: sessionIntentRow?.modalOpenSessions ?? 0,
    formStartSessions: sessionIntentRow?.formStartSessions ?? 0,
    contactLinkSessions: sessionIntentRow?.contactLinkSessions ?? 0,
  };

  const variantIntentsMap = new Map(
    variantIntentRows
      .filter((r): r is { variant: CtaVariant; count: number } => r.variant !== null)
      .map((r) => [r.variant, r.count]),
  );
  const variantEventsMap = new Map(
    variantEventRows
      .filter((r): r is { variant: CtaVariant; clicks: number } => r.variant !== null)
      .map((r) => [r.variant, r.clicks]),
  );
  const allVariants = Array.from(
    new Set([...variantIntentsMap.keys(), ...variantEventsMap.keys()]),
  );
  const ctaVariantPerformance = allVariants
    .map((variant) => ({
      variant,
      label: CTA_VARIANT_LABELS[variant],
      intents: variantIntentsMap.get(variant) ?? 0,
      conversions: variantEventsMap.get(variant) ?? 0,
    }))
    .sort((a, b) => b.conversions - a.conversions || b.intents - a.intents);

  return {
    ctaByChannel: ctaByChannelRows.map((row) => ({
      channel: row.channel as CtaChannel,
      label: CTA_CHANNEL_LABELS[row.channel as CtaChannel],
      clicks: row.clicks,
    })),
    ctaIntentsByAction: ctaIntentsByActionRows.map((row) => ({
      action: row.action as CtaIntentAction,
      label: CTA_INTENT_ACTION_LABELS[row.action as CtaIntentAction],
      count: row.count,
    })),
    placementFunnel,
    articleFunnel,
    deviceFunnel,
    sessionFunnel,
    ctaVariantPerformance,
    topConvertingPosts: topConvertingRawRows
      .map((row) => {
        const meta = convertingPostDetailsMap.get(row.targetPostId);
        if (!meta) return null;
        return {
          id: row.targetPostId,
          title: meta.title,
          slug: meta.slug,
          views: meta.views,
          conversions: row.count,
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
