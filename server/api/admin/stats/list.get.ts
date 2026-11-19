import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm';
import { normalizeInput } from '~/core/normalize';
import { formatShortJalaliDayMonth, resolveStatsDateRange } from '~/core/statsUtils';
import { StatsListDtoSchema, StatsListQuerySchema } from '~/domain/stats';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawQuery = getQuery(event);
  const parsed = StatsListQuerySchema.safeParse({
    period: rawQuery.period,
    startDate: typeof rawQuery.startDate === 'string' ? normalizeInput(rawQuery.startDate) : '',
    endDate: typeof rawQuery.endDate === 'string' ? normalizeInput(rawQuery.endDate) : '',
  });

  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'پارامترهای فیلتر آمار نامعتبر است.' });
  }

  const { period, startDate: jStart, endDate: jEnd } = parsed.data;
  const { startDate, endDate, chartStartDate, rangeLabel } = resolveStatsDateRange(
    period,
    jStart,
    jEnd,
  );

  const db = getDb();

  const [[totalRow], postRows, trendRows] = await Promise.all([
    db
      .select({
        totalViews: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
      })
      .from(schema.postViews)
      .where(and(gte(schema.postViews.viewDate, startDate), lte(schema.postViews.viewDate, endDate))),
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        periodViews: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
      })
      .from(schema.postViews)
      .innerJoin(schema.posts, eq(schema.postViews.postId, schema.posts.id))
      .where(and(gte(schema.postViews.viewDate, startDate), lte(schema.postViews.viewDate, endDate)))
      .groupBy(schema.posts.id)
      .orderBy(desc(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0)`)),
    db
      .select({
        viewDate: schema.postViews.viewDate,
        views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
      })
      .from(schema.postViews)
      .where(and(gte(schema.postViews.viewDate, chartStartDate), lte(schema.postViews.viewDate, endDate)))
      .groupBy(schema.postViews.viewDate)
      .orderBy(asc(schema.postViews.viewDate)),
  ]);

  return StatsListDtoSchema.parse({
    period,
    rangeLabel,
    totalViews: totalRow?.totalViews ?? 0,
    topPost: postRows[0] ?? null,
    posts: postRows,
    overallTrend: trendRows.map((row) => ({
      dateKey: row.viewDate,
      jalaliLabel: formatShortJalaliDayMonth(row.viewDate),
      views: row.views,
    })),
  });
});
