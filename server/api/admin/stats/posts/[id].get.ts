import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { getTehranDateKey } from '~/core/date';
import { formatShortJalaliDayMonth, shiftTehranDateKey } from '~/core/statsUtils';
import { PostChartSeriesDtoSchema, StatsPeriodSchema } from '~/domain/stats';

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

  return PostChartSeriesDtoSchema.parse({
    postId: post.id,
    title: post.title,
    series: rows.map((row) => ({
      dateKey: row.viewDate,
      jalaliLabel: formatShortJalaliDayMonth(row.viewDate),
      views: row.viewCount,
    })),
  });
});
