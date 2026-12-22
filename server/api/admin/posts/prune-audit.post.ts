import { and, asc, gt, gte, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { getTehranDateKey } from '~/core/date';
import { normalizePruneLookupToken } from '~/core/pruneAudit';
import { shiftTehranDateKey } from '~/core/statsUtils';
import {
  PruneAuditInputSchema,
  type PruneAuditResponseDto,
  type PruneIncomingLinkDto,
  type PruneTargetResultDto,
} from '~/domain/postPrune';
import { extractIncomingLinksForTargets } from '#server/utils/pruneLinks';

const PRUNE_SOURCE_BATCH_SIZE = 50;

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const { inputs } = await readValidatedBody(
    event,
    PruneAuditInputSchema,
    'لیست مقالات ارسالی نامعتبر است.',
  );

  const config = useRuntimeConfig(event);
  const siteUrl = config.public.siteUrl || 'https://vakilemali.com';

  const parsedEntries = inputs.map((raw) => ({
    raw,
    token: normalizePruneLookupToken(raw, siteUrl, { allowBareNumericId: true }),
  }));

  const requestedIds = Array.from(
    new Set(
      parsedEntries
        .map((e) => (e.token?.kind === 'id' ? e.token.postId : null))
        .filter((id): id is number => id !== null),
    ),
  );

  const requestedSlugsLower = Array.from(
    new Set(
      parsedEntries
        .map((e) => (e.token?.kind === 'slug' ? e.token.slug.toLowerCase() : null))
        .filter((slug): slug is string => slug !== null),
    ),
  );

  const tehranToday = getTehranDateKey(new Date());

  if (requestedIds.length === 0 && requestedSlugsLower.length === 0) {
    return {
      generatedAt: tehranToday,
      summary: {
        requestedCount: inputs.length,
        matchedCount: 0,
        notFoundCount: inputs.length,
        totalIncomingLinks: 0,
        liveIncomingLinksCount: 0,
      },
      targets: [],
      notFoundInputs: inputs,
    } satisfies PruneAuditResponseDto;
  }

  const db = getDb();
  const matchConditions: SQL[] = [];
  if (requestedIds.length > 0) {
    matchConditions.push(inArray(schema.posts.id, requestedIds));
  }
  if (requestedSlugsLower.length > 0) {
    matchConditions.push(
      inArray(sql<string>`LOWER(${schema.posts.slug})`, requestedSlugsLower),
    );
  }

  const matchedRows = await db
    .select({
      id: schema.posts.id,
      title: schema.posts.title,
      slug: schema.posts.slug,
      status: schema.posts.status,
      redirectUrl: schema.posts.redirectUrl,
      viewCount: schema.posts.viewCount,
    })
    .from(schema.posts)
    .where(matchConditions.length === 1 ? matchConditions[0] : or(...matchConditions));

  const targetById = new Map(matchedRows.map((row) => [row.id, row]));
  const targetIdBySlugLower = new Map(
    matchedRows.map((row) => [row.slug.toLowerCase(), row.id]),
  );

  const orderedTargetIds: number[] = [];
  const seenTargetIds = new Set<number>();
  const notFoundInputs: string[] = [];

  for (const entry of parsedEntries) {
    if (!entry.token) {
      notFoundInputs.push(entry.raw);
      continue;
    }

    const foundId =
      entry.token.kind === 'id'
        ? targetById.has(entry.token.postId)
          ? entry.token.postId
          : undefined
        : targetIdBySlugLower.get(entry.token.slug.toLowerCase());

    if (foundId === undefined) {
      notFoundInputs.push(entry.raw);
      continue;
    }

    if (!seenTargetIds.has(foundId)) {
      seenTargetIds.add(foundId);
      orderedTargetIds.push(foundId);
    }
  }

  if (orderedTargetIds.length === 0) {
    return {
      generatedAt: tehranToday,
      summary: {
        requestedCount: inputs.length,
        matchedCount: 0,
        notFoundCount: notFoundInputs.length,
        totalIncomingLinks: 0,
        liveIncomingLinksCount: 0,
      },
      targets: [],
      notFoundInputs,
    } satisfies PruneAuditResponseDto;
  }

  const start30 = shiftTehranDateKey(tehranToday, -29);
  const start365 = shiftTehranDateKey(tehranToday, -364);
  const start365Timestamp = new Date(`${start365}T00:00:00+03:30`);
  const attributedPostExpr = sql<number>`COALESCE(${schema.ctaEvents.attributedPostId}, ${schema.ctaEvents.postId})::int`;

  const limitDb = createConcurrencyLimiter(3);
  const [
    targetViews30Rows,
    targetViews365Rows,
    cta365Rows,
    inquiry365Rows,
    sourceViews30Rows,
  ] = await Promise.all([
    limitDb(() =>
      db
        .select({
          postId: schema.postViews.postId,
          views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
          engagedReads: sql<number>`COALESCE(SUM(${schema.postViews.engagedReads}), 0)::int`,
        })
        .from(schema.postViews)
        .where(
          and(
            inArray(schema.postViews.postId, orderedTargetIds),
            gte(schema.postViews.viewDate, start30),
          ),
        )
        .groupBy(schema.postViews.postId),
    ),
    limitDb(() =>
      db
        .select({
          postId: schema.postViews.postId,
          views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
        })
        .from(schema.postViews)
        .where(
          and(
            inArray(schema.postViews.postId, orderedTargetIds),
            gte(schema.postViews.viewDate, start365),
          ),
        )
        .groupBy(schema.postViews.postId),
    ),
    limitDb(() =>
      db
        .select({
          postId: attributedPostExpr,
          count: sql<number>`COUNT(*)::int`,
        })
        .from(schema.ctaEvents)
        .where(
          and(
            gte(schema.ctaEvents.eventDate, start365),
            inArray(attributedPostExpr, orderedTargetIds),
          ),
        )
        .groupBy(attributedPostExpr),
    ),
    limitDb(() =>
      db
        .select({
          postId: schema.contactInquiries.sourcePostId,
          count: sql<number>`COUNT(*)::int`,
        })
        .from(schema.contactInquiries)
        .where(
          and(
            gte(schema.contactInquiries.createdAt, start365Timestamp),
            inArray(schema.contactInquiries.sourcePostId, orderedTargetIds),
          ),
        )
        .groupBy(schema.contactInquiries.sourcePostId),
    ),
    limitDb(() =>
      db
        .select({
          postId: schema.postViews.postId,
          views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
        })
        .from(schema.postViews)
        .where(gte(schema.postViews.viewDate, start30))
        .groupBy(schema.postViews.postId),
    ),
  ]);

  const views30Map = new Map(targetViews30Rows.map((r) => [r.postId, r]));
  const views365Map = new Map(targetViews365Rows.map((r) => [r.postId, r.views]));
  const cta365Map = new Map(cta365Rows.map((r) => [r.postId, r.count]));
  const inquiry365Map = new Map(
    inquiry365Rows
      .filter((r): r is { postId: number; count: number } => r.postId !== null)
      .map((r) => [r.postId, r.count]),
  );
  const sourceViews30Map = new Map(sourceViews30Rows.map((r) => [r.postId, r.views]));

  const incomingLinksMap = new Map<number, PruneIncomingLinkDto[]>();
  for (const targetId of seenTargetIds) {
    incomingLinksMap.set(targetId, []);
  }

  let lastSourceId = 0;
  while (true) {
    const batch = await db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        content: schema.posts.content,
      })
      .from(schema.posts)
      .where(
        and(
          gt(schema.posts.id, lastSourceId),
          publishedPublicWhere(),
          ilike(schema.posts.content, '%href%'),
        ),
      )
      .orderBy(asc(schema.posts.id))
      .limit(PRUNE_SOURCE_BATCH_SIZE);

    if (batch.length === 0) {
      break;
    }

    const batchLinksMap = extractIncomingLinksForTargets({
      sourcePosts: batch.map((src) => ({
        ...src,
        viewsLast30Days: sourceViews30Map.get(src.id) ?? 0,
      })),
      targetIds: seenTargetIds,
      targetIdBySlugLower,
      siteUrl,
    });

    for (const [targetId, links] of batchLinksMap.entries()) {
      if (links.length === 0) continue;
      const bucket = incomingLinksMap.get(targetId);
      if (bucket) {
        bucket.push(...links);
      }
    }

    const lastRow = batch[batch.length - 1];
    if (!lastRow || batch.length < PRUNE_SOURCE_BATCH_SIZE) {
      break;
    }
    lastSourceId = lastRow.id;
    await new Promise<void>((resolve) => setImmediate(resolve));
  }

  for (const links of incomingLinksMap.values()) {
    links.sort(
      (a, b) =>
        Number(a.sourceInTargetList) - Number(b.sourceInTargetList) ||
        b.sourceViewsLast30Days - a.sourceViewsLast30Days ||
        a.sourcePostId - b.sourcePostId,
    );
  }

  let totalIncomingLinks = 0;
  let liveIncomingLinksCount = 0;

  const targets: PruneTargetResultDto[] = orderedTargetIds.map((id) => {
    const row = targetById.get(id)!;
    const links = incomingLinksMap.get(id) ?? [];
    totalIncomingLinks += links.length;
    liveIncomingLinksCount += links.filter((l) => !l.sourceInTargetList).length;

    const v30 = views30Map.get(id);
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      status: row.status,
      redirectUrl: row.redirectUrl ?? null,
      metrics: {
        viewsLast30Days: v30?.views ?? 0,
        viewsLast365Days: views365Map.get(id) ?? 0,
        totalViews: row.viewCount,
        engagedReads30Days: v30?.engagedReads ?? 0,
        ctaConversions365Days: cta365Map.get(id) ?? 0,
        inquiries365Days: inquiry365Map.get(id) ?? 0,
      },
      incomingLinksCount: links.length,
      incomingLinks: links,
    };
  });

  return {
    generatedAt: tehranToday,
    summary: {
      requestedCount: inputs.length,
      matchedCount: targets.length,
      notFoundCount: notFoundInputs.length,
      totalIncomingLinks,
      liveIncomingLinksCount,
    },
    targets,
    notFoundInputs,
  } satisfies PruneAuditResponseDto;
});
