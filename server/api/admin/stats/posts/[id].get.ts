import { and, asc, eq, gte, lte, sql } from 'drizzle-orm';
import { getTehranDateKey } from '~/core/date';
import { mergeDailyTrafficTrends, shiftTehranDateKey } from '~/core/statsUtils';
import { type PostChartSeriesDto, StatsPeriodSchema } from '~/domain/stats';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const postId = readPositiveIdParam(event, 'id', 'شناسه مقاله نامعتبر است.');

  const rawQuery = getQuery(event);
  const periodParsed = StatsPeriodSchema.safeParse(rawQuery.period);
  const period = periodParsed.success ? periodParsed.data : 'month';

  const db = getDb();
  const [post] = await db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(eq(schema.posts.id, postId))
    .limit(1);

  if (!post) {
    throw createError({ statusCode: 404, message: 'مقاله مورد نظر یافت نشد.' });
  }

  const tehranToday = getTehranDateKey(new Date());
  const daysBack = period === 'year' ? 364 : 29;
  const startDate = shiftTehranDateKey(tehranToday, -daysBack);

  const [rows, intentRows, conversionRows] = await Promise.all([
    db
      .select({
        viewDate: schema.postViews.viewDate,
        viewCount: schema.postViews.viewCount,
        engagedReads: schema.postViews.engagedReads,
        totalEngagedSeconds: schema.postViews.totalEngagedSeconds,
        article50Reads: schema.postViews.article50Reads,
        inlineImpressions: schema.postViews.inlineImpressions,
        bottomImpressions: schema.postViews.bottomImpressions,
      })
      .from(schema.postViews)
      .where(
        and(
          eq(schema.postViews.postId, post.id),
          gte(schema.postViews.viewDate, startDate),
          lte(schema.postViews.viewDate, tehranToday),
        ),
      )
      .orderBy(asc(schema.postViews.viewDate)),
    db
      .select({
        eventDate: schema.ctaIntents.eventDate,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaIntents)
      .where(
        and(
          sql`COALESCE(${schema.ctaIntents.attributedPostId}, ${schema.ctaIntents.postId}) = ${post.id}`,
          gte(schema.ctaIntents.eventDate, startDate),
          lte(schema.ctaIntents.eventDate, tehranToday),
        ),
      )
      .groupBy(schema.ctaIntents.eventDate),
    db
      .select({
        eventDate: schema.ctaEvents.eventDate,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(schema.ctaEvents)
      .where(
        and(
          sql`COALESCE(${schema.ctaEvents.attributedPostId}, ${schema.ctaEvents.postId}) = ${post.id}`,
          gte(schema.ctaEvents.eventDate, startDate),
          lte(schema.ctaEvents.eventDate, tehranToday),
        ),
      )
      .groupBy(schema.ctaEvents.eventDate),
  ]);

  let totalViews = 0;
  let totalEngagedReads = 0;
  let totalEngagedSeconds = 0;
  let totalArticle50Reads = 0;
  let totalInlineImpressions = 0;
  let totalBottomImpressions = 0;
  let totalIntents = 0;
  let totalConversions = 0;

  const intentByDate = new Map<string, number>();
  for (const row of intentRows) {
    intentByDate.set(row.eventDate, row.count);
    totalIntents += row.count;
  }

  const conversionByDate = new Map<string, number>();
  for (const row of conversionRows) {
    conversionByDate.set(row.eventDate, row.count);
    totalConversions += row.count;
  }

  const viewByDate = new Map(rows.map((r) => [r.viewDate, r]));
  for (const row of rows) {
    totalViews += row.viewCount;
    totalEngagedReads += row.engagedReads;
    totalEngagedSeconds += row.totalEngagedSeconds;
    totalArticle50Reads += row.article50Reads;
    totalInlineImpressions += row.inlineImpressions;
    totalBottomImpressions += row.bottomImpressions;
  }

  const allDates = Array.from(
    new Set([...viewByDate.keys(), ...intentByDate.keys(), ...conversionByDate.keys()]),
  );

  const series = mergeDailyTrafficTrends(
    allDates.map((viewDate) => {
      const viewRow = viewByDate.get(viewDate);
      return {
        viewDate,
        views: viewRow?.viewCount ?? 0,
        engagedReads: viewRow?.engagedReads ?? 0,
        totalEngagedSeconds: viewRow?.totalEngagedSeconds ?? 0,
        intents: intentByDate.get(viewDate) ?? 0,
        conversions: conversionByDate.get(viewDate) ?? 0,
      };
    }),
    [],
    {
      startDateKey: startDate,
      endDateKey: tehranToday,
    },
  );

  return {
    totalViews,
    totalEngagedReads,
    totalArticle50Reads,
    totalInlineImpressions,
    totalBottomImpressions,
    totalIntents,
    totalConversions,
    avgEngagedSeconds:
      totalEngagedReads > 0 ? Math.round(totalEngagedSeconds / totalEngagedReads) : 0,
    series,
  } satisfies PostChartSeriesDto;
});
