import { and, asc, gte, lte, sql, type Column } from 'drizzle-orm';
import { getDb, schema } from '#server/db';
import type { StaticPageKey } from '~/domain/analytics';

function buildDateRangeFilter(dateCol: Column, startDate: string, endDate?: string) {
  return endDate
    ? and(gte(dateCol, startDate), lte(dateCol, endDate))
    : gte(dateCol, startDate);
}

export async function queryPageViewsBreakdown(
  startDate: string,
  endDate?: string,
): Promise<Array<{ pageKey: StaticPageKey; views: number }>> {
  const db = getDb();
  const rows = await db
    .select({
      pageKey: schema.pageViews.pageKey,
      views: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int`,
    })
    .from(schema.pageViews)
    .where(buildDateRangeFilter(schema.pageViews.viewDate, startDate, endDate))
    .groupBy(schema.pageViews.pageKey);

  return rows.map((row) => ({
    pageKey: row.pageKey as StaticPageKey,
    views: row.views,
  }));
}

export async function queryDailyPostViews(startDate: string, endDate?: string) {
  const db = getDb();
  return db
    .select({
      viewDate: schema.postViews.viewDate,
      views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
      engagedReads: sql<number>`COALESCE(SUM(${schema.postViews.engagedReads}), 0)::int`,
      totalEngagedSeconds: sql<number>`COALESCE(SUM(${schema.postViews.totalEngagedSeconds}), 0)::int`,
      google: sql<number>`COALESCE(SUM(${schema.postViews.googleViews}), 0)::int`,
      social: sql<number>`COALESCE(SUM(${schema.postViews.socialViews}), 0)::int`,
      direct: sql<number>`COALESCE(SUM(${schema.postViews.directViews}), 0)::int`,
      mobile: sql<number>`COALESCE(SUM(${schema.postViews.mobileViews}), 0)::int`,
      desktop: sql<number>`COALESCE(SUM(${schema.postViews.desktopViews}), 0)::int`,
    })
    .from(schema.postViews)
    .where(buildDateRangeFilter(schema.postViews.viewDate, startDate, endDate))
    .groupBy(schema.postViews.viewDate)
    .orderBy(asc(schema.postViews.viewDate));
}

export async function queryDailyPageViews(startDate: string, endDate?: string) {
  const db = getDb();
  return db
    .select({
      viewDate: schema.pageViews.viewDate,
      views: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int`,
      google: sql<number>`COALESCE(SUM(${schema.pageViews.googleViews}), 0)::int`,
      social: sql<number>`COALESCE(SUM(${schema.pageViews.socialViews}), 0)::int`,
      direct: sql<number>`COALESCE(SUM(${schema.pageViews.directViews}), 0)::int`,
      mobile: sql<number>`COALESCE(SUM(${schema.pageViews.mobileViews}), 0)::int`,
      desktop: sql<number>`COALESCE(SUM(${schema.pageViews.desktopViews}), 0)::int`,
    })
    .from(schema.pageViews)
    .where(buildDateRangeFilter(schema.pageViews.viewDate, startDate, endDate))
    .groupBy(schema.pageViews.viewDate)
    .orderBy(asc(schema.pageViews.viewDate));
}
