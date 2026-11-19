import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { getTehranDateKey } from '~/core/date';
import { formatShortJalaliDayMonth, shiftTehranDateKey } from '~/core/statsUtils';
import { PositiveIdSchema } from '~/domain/common';
import { PostChartSeriesDtoSchema, StatsPeriodSchema } from '~/domain/stats';
import { getDb, schema } from '../../../../db';
import { requireAdmin } from '../../../../utils/auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه مقاله نامعتبر است.' });
  }

  const rawQuery = getQuery(event);
  const periodParsed = StatsPeriodSchema.safeParse(rawQuery.period);
  const period = periodParsed.success ? periodParsed.data : 'month';

  const db = getDb();
  const [post] = await db
    .select({ id: schema.posts.id, title: schema.posts.title })
    .from(schema.posts)
    .where(eq(schema.posts.id, idParsed.data))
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
