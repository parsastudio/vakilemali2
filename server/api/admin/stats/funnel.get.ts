import { and, desc, eq, gte, inArray, isNotNull, sql } from 'drizzle-orm';
import {
  CTA_CHANNEL_LABELS,
  CTA_INTENT_ACTION_LABELS,
  CTA_VARIANT_LABELS,
  DEVICE_TYPE_LABELS,
} from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { computePlacementFunnelStats, shiftTehranDateKey } from '~/core/statsUtils';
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
  setResponseHeader(event, 'Cache-Control', CACHE_CONTROL_PRIVATE_NO_STORE);

  const { days } = validateWithSchema(
    FunnelStatsQuerySchema,
    getQuery(event),
    'بازه زمانی انتخاب‌شده نامعتبر است.',
  );
  const cacheKey = `stats:funnel:${days}`;
  const cached = await getExpiringCacheItem<FunnelStatsDto>(cacheKey);
  if (cached) {
    return cached;
  }

  const daysCount = Number(days);

  const db = getDb();
  const limitDb = createConcurrencyLimiter(3);
  const tehranToday = getTehranDateKey(new Date());
  const rangeStart = shiftTehranDateKey(tehranToday, -(daysCount - 1));
  const rangeStartTimestamp = new Date(`${rangeStart}T00:00:00+03:30`);

  function querySearchTerms(zeroResultOnly: boolean) {
    const latestResultCountExpr = sql<number>`(ARRAY_AGG(${schema.searchQueries.lastResultCount} ORDER BY ${schema.searchQueries.searchDate} DESC))[1]::int`;
    const baseQuery = db
      .select({
        query: schema.searchQueries.query,
        searchCount: sql<number>`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)::int`,
        lastResultCount: latestResultCountExpr,
      })
      .from(schema.searchQueries)
      .where(gte(schema.searchQueries.searchDate, rangeStart))
      .groupBy(schema.searchQueries.query);

    const filteredQuery = zeroResultOnly
      ? baseQuery.having(
          sql`(ARRAY_AGG(${schema.searchQueries.lastResultCount} ORDER BY ${schema.searchQueries.searchDate} DESC))[1] = 0`,
        )
      : baseQuery;

    return filteredQuery
      .orderBy(desc(sql`COALESCE(SUM(${schema.searchQueries.searchCount}), 0)`))
      .limit(10);
  }

  const [
    ctaEventsGroupedRows,
    ctaIntentsGroupedRows,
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
    limitDb(() =>
      db
        .select({
          placement: schema.ctaEvents.placement,
          channel: schema.ctaEvents.channel,
          clicks: sql<number>`COUNT(*)::int`,
        })
        .from(schema.ctaEvents)
        .where(gte(schema.ctaEvents.eventDate, rangeStart))
        .groupBy(schema.ctaEvents.placement, schema.ctaEvents.channel),
    ),
    limitDb(() =>
      db
        .select({
          placement: schema.ctaIntents.placement,
          action: schema.ctaIntents.action,
          count: sql<number>`COUNT(*)::int`,
        })
        .from(schema.ctaIntents)
        .where(gte(schema.ctaIntents.eventDate, rangeStart))
        .groupBy(schema.ctaIntents.placement, schema.ctaIntents.action),
    ),
    limitDb(() => queryAttributedPostCounts('ctaEvents', rangeStart, undefined, 8)),
    limitDb(() => querySearchTerms(false)),
    limitDb(() =>
      querySearchTerms(true).then((rows) =>
        rows.map(({ query, searchCount }) => ({ query, searchCount })),
      ),
    ),
    limitDb(() =>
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
          and(eq(schema.postTerms.postId, schema.posts.id), publishedPublicWhere()),
        )
        .groupBy(schema.terms.id),
    ),
    limitDb(() =>
      db
        .select({
          termId: schema.postTerms.termId,
          periodViews: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
        })
        .from(schema.postTerms)
        .innerJoin(
          schema.posts,
          and(eq(schema.postTerms.postId, schema.posts.id), publishedPublicWhere()),
        )
        .innerJoin(
          schema.postViews,
          and(eq(schema.postViews.postId, schema.posts.id), gte(schema.postViews.viewDate, rangeStart)),
        )
        .groupBy(schema.postTerms.termId),
    ),
    limitDb(() =>
      db
        .select({
          leadQuality: schema.contactInquiries.leadQuality,
          total: sql<number>`COUNT(*)::int`,
        })
        .from(schema.contactInquiries)
        .where(gte(schema.contactInquiries.createdAt, rangeStartTimestamp))
        .groupBy(schema.contactInquiries.leadQuality),
    ),
    limitDb(() =>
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
    ),
    limitDb(() =>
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
    ),
    limitDb(() =>
      db
        .select({
          mobileViews: sql<number>`COALESCE(SUM(${schema.pageViews.mobileViews}), 0)::int`,
          desktopViews: sql<number>`COALESCE(SUM(${schema.pageViews.desktopViews}), 0)::int`,
        })
        .from(schema.pageViews)
        .where(gte(schema.pageViews.viewDate, rangeStart)),
    ),
    limitDb(() =>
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
    ),
    limitDb(() =>
      db
        .select({
          deviceType: schema.ctaEvents.deviceType,
          channel: schema.ctaEvents.channel,
          clicks: sql<number>`COUNT(*)::int`,
        })
        .from(schema.ctaEvents)
        .where(gte(schema.ctaEvents.eventDate, rangeStart))
        .groupBy(schema.ctaEvents.deviceType, schema.ctaEvents.channel),
    ),
    limitDb(() =>
      db
        .select({
          deviceType: schema.ctaIntents.deviceType,
          action: schema.ctaIntents.action,
          count: sql<number>`COUNT(*)::int`,
        })
        .from(schema.ctaIntents)
        .where(gte(schema.ctaIntents.eventDate, rangeStart))
        .groupBy(schema.ctaIntents.deviceType, schema.ctaIntents.action),
    ),
    limitDb(() =>
      db
        .select({
          intentSessions: sql<number>`COUNT(DISTINCT ${schema.ctaIntents.sessionId})::int`,
          modalOpenSessions: sql<number>`COUNT(DISTINCT ${schema.ctaIntents.sessionId}) FILTER (WHERE ${schema.ctaIntents.action} = 'modal_open')::int`,
          formStartSessions: sql<number>`COUNT(DISTINCT ${schema.ctaIntents.sessionId}) FILTER (WHERE ${schema.ctaIntents.action} = 'form_start')::int`,
          contactLinkSessions: sql<number>`COUNT(DISTINCT ${schema.ctaIntents.sessionId}) FILTER (WHERE ${schema.ctaIntents.action} = 'contact_link_click')::int`,
        })
        .from(schema.ctaIntents)
        .where(and(gte(schema.ctaIntents.eventDate, rangeStart), isNotNull(schema.ctaIntents.sessionId))),
    ),
    limitDb(() =>
      db
        .select({
          convertingSessions: sql<number>`COUNT(DISTINCT ${schema.ctaEvents.sessionId})::int`,
        })
        .from(schema.ctaEvents)
        .where(and(gte(schema.ctaEvents.eventDate, rangeStart), isNotNull(schema.ctaEvents.sessionId))),
    ),
    limitDb(() =>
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
    ),
    limitDb(() =>
      db
        .select({
          variant: schema.ctaIntents.ctaVariant,
          count: sql<number>`COUNT(*)::int`,
        })
        .from(schema.ctaIntents)
        .where(and(gte(schema.ctaIntents.eventDate, rangeStart), isNotNull(schema.ctaIntents.ctaVariant)))
        .groupBy(schema.ctaIntents.ctaVariant),
    ),
    limitDb(() =>
      db
        .select({
          variant: schema.ctaEvents.ctaVariant,
          clicks: sql<number>`COUNT(*)::int`,
        })
        .from(schema.ctaEvents)
        .where(and(gte(schema.ctaEvents.eventDate, rangeStart), isNotNull(schema.ctaEvents.ctaVariant)))
        .groupBy(schema.ctaEvents.ctaVariant),
    ),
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

  const channelTotalsMap = new Map<CtaChannel, number>();
  const placementChannelMap = new Map<CtaPlacement, Partial<Record<CtaChannel, number>>>();
  for (const row of ctaEventsGroupedRows) {
    const placement = row.placement as CtaPlacement;
    const channel = row.channel as CtaChannel;
    channelTotalsMap.set(channel, (channelTotalsMap.get(channel) ?? 0) + row.clicks);
    const bucket = placementChannelMap.get(placement) ?? {};
    bucket[channel] = (bucket[channel] ?? 0) + row.clicks;
    placementChannelMap.set(placement, bucket);
  }

  const actionTotalsMap = new Map<CtaIntentAction, number>();
  const placementActionMap = new Map<CtaPlacement, Partial<Record<CtaIntentAction, number>>>();
  for (const row of ctaIntentsGroupedRows) {
    const placement = row.placement as CtaPlacement;
    const action = row.action as CtaIntentAction;
    actionTotalsMap.set(action, (actionTotalsMap.get(action) ?? 0) + row.count);
    const bucket = placementActionMap.get(placement) ?? {};
    bucket[action] = (bucket[action] ?? 0) + row.count;
    placementActionMap.set(placement, bucket);
  }

  const ctaByChannel = Array.from(channelTotalsMap.entries())
    .map(([channel, clicks]) => ({
      channel,
      label: CTA_CHANNEL_LABELS[channel],
      clicks,
    }))
    .sort((a, b) => b.clicks - a.clicks);

  const ctaIntentsByAction = Array.from(actionTotalsMap.entries())
    .map(([action, count]) => ({
      action,
      label: CTA_INTENT_ACTION_LABELS[action],
      count,
    }))
    .sort((a, b) => b.count - a.count);

  const allPlacementKeys = Array.from(
    new Set([...placementChannelMap.keys(), ...placementActionMap.keys()]),
  );

  const placementFunnel = allPlacementKeys
    .map((placement) =>
      computePlacementFunnelStats(
        placement,
        placementChannelMap.get(placement) ?? {},
        placementActionMap.get(placement) ?? {},
      ),
    )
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

  const response: FunnelStatsDto = {
    ctaByChannel,
    ctaIntentsByAction,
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
  };

  await setExpiringCacheItem(cacheKey, response, 60);
  return response;
});
