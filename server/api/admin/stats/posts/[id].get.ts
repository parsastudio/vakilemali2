import { and, asc, eq, gte, lte } from 'drizzle-orm';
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
    .select({ id: schema.posts.id, title: schema.posts.title })
    .from(schema.posts)
    .where(eq(schema.posts.id, postId))
    .limit(1);

  if (!post) {
    throw createError({ statusCode: 404, message: 'مقاله مورد نظر یافت نشد.' });
  }

  const tehranToday = getTehranDateKey(new Date());
  const daysBack = period === 'year' ? 365 : 30;
  const startDate = shiftTehranDateKey(tehranToday, -daysBack);

  const rows = await db
    .select({
      viewDate: schema.postViews.viewDate,
      viewCount: schema.postViews.viewCount,
      engagedReads: schema.postViews.engagedReads,
      totalEngagedSeconds: schema.postViews.totalEngagedSeconds,
    })
    .from(schema.postViews)
    .where(
      and(
        eq(schema.postViews.postId, post.id),
        gte(schema.postViews.viewDate, startDate),
        lte(schema.postViews.viewDate, tehranToday),
      ),
    )
    .orderBy(asc(schema.postViews.viewDate));

  let totalViews = 0;
  let totalEngagedReads = 0;
  let totalEngagedSeconds = 0;

  for (const row of rows) {
    totalViews += row.viewCount;
    totalEngagedReads += row.engagedReads;
    totalEngagedSeconds += row.totalEngagedSeconds;
  }

  const series = mergeDailyTrafficTrends(
    rows.map((row) => ({
      viewDate: row.viewDate,
      views: row.viewCount,
      engagedReads: row.engagedReads,
      totalEngagedSeconds: row.totalEngagedSeconds,
    })),
    [],
    {
      startDateKey: startDate,
      endDateKey: tehranToday,
    },
  );

  return {
    postId: post.id,
    title: post.title,
    totalViews,
    totalEngagedReads,
    avgEngagedSeconds:
      totalEngagedReads > 0 ? Math.round(totalEngagedSeconds / totalEngagedReads) : 0,
    series,
  } satisfies PostChartSeriesDto;
});
