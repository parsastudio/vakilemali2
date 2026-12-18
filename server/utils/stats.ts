import { and, asc, desc, gte, lte, sql, type Column } from 'drizzle-orm';
import { getDb, schema } from '#server/db';
import type { StaticPageKey } from '~/domain/analytics';

function buildDateRangeFilter(dateCol: Column, startDate: string, endDate?: string) {
  return endDate
    ? and(gte(dateCol, startDate), lte(dateCol, endDate))
    : gte(dateCol, startDate);
}

function buildTrafficBreakdownSelect<
  TTable extends {
    googleViews: Column;
    socialViews: Column;
    directViews: Column;
    mobileViews: Column;
    desktopViews: Column;
  },
>(table: TTable) {
  return {
    google: sql<number>`COALESCE(SUM(${table.googleViews}), 0)::int`,
    social: sql<number>`COALESCE(SUM(${table.socialViews}), 0)::int`,
    direct: sql<number>`COALESCE(SUM(${table.directViews}), 0)::int`,
    mobile: sql<number>`COALESCE(SUM(${table.mobileViews}), 0)::int`,
    desktop: sql<number>`COALESCE(SUM(${table.desktopViews}), 0)::int`,
  };
}

export async function queryTrafficSummaryTotals(
  source: 'postViews',
  startDate: string,
  endDate: string,
): Promise<
  | {
      totalViews: number;
      engagedReads: number;
      totalEngagedSeconds: number;
      article50Reads: number;
      inlineImpressions: number;
      bottomImpressions: number;
      google: number;
      social: number;
      mobile: number;
    }
  | undefined
>;
export async function queryTrafficSummaryTotals(
  source: 'pageViews',
  startDate: string,
  endDate: string,
): Promise<
  | {
      totalViews: number;
      google: number;
      social: number;
      mobile: number;
    }
  | undefined
>;
export async function queryTrafficSummaryTotals(
  source: 'postViews' | 'pageViews',
  startDate: string,
  endDate: string,
) {
  const db = getDb();
  if (source === 'postViews') {
    const [row] = await db
      .select({
        totalViews: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
        engagedReads: sql<number>`COALESCE(SUM(${schema.postViews.engagedReads}), 0)::int`,
        totalEngagedSeconds: sql<number>`COALESCE(SUM(${schema.postViews.totalEngagedSeconds}), 0)::int`,
        article50Reads: sql<number>`COALESCE(SUM(${schema.postViews.article50Reads}), 0)::int`,
        inlineImpressions: sql<number>`COALESCE(SUM(${schema.postViews.inlineImpressions}), 0)::int`,
        bottomImpressions: sql<number>`COALESCE(SUM(${schema.postViews.bottomImpressions}), 0)::int`,
        google: sql<number>`COALESCE(SUM(${schema.postViews.googleViews}), 0)::int`,
        social: sql<number>`COALESCE(SUM(${schema.postViews.socialViews}), 0)::int`,
        mobile: sql<number>`COALESCE(SUM(${schema.postViews.mobileViews}), 0)::int`,
      })
      .from(schema.postViews)
      .where(buildDateRangeFilter(schema.postViews.viewDate, startDate, endDate));
    return row;
  }

  const [row] = await db
    .select({
      totalViews: sql<number>`COALESCE(SUM(${schema.pageViews.viewCount}), 0)::int`,
      google: sql<number>`COALESCE(SUM(${schema.pageViews.googleViews}), 0)::int`,
      social: sql<number>`COALESCE(SUM(${schema.pageViews.socialViews}), 0)::int`,
      mobile: sql<number>`COALESCE(SUM(${schema.pageViews.mobileViews}), 0)::int`,
    })
    .from(schema.pageViews)
    .where(buildDateRangeFilter(schema.pageViews.viewDate, startDate, endDate));
  return row;
}

export async function queryAttributedPostCounts(
  source: 'ctaEvents' | 'ctaIntents',
  startDate: string,
  endDate?: string,
  limit?: number,
) {
  const db = getDb();
  const table = source === 'ctaEvents' ? schema.ctaEvents : schema.ctaIntents;
  const attributedExpr = sql<number>`COALESCE(${table.attributedPostId}, ${table.postId})::int`;
  const baseQuery = db
    .select({
      targetPostId: attributedExpr,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(table)
    .where(
      and(
        buildDateRangeFilter(table.eventDate, startDate, endDate),
        sql`COALESCE(${table.attributedPostId}, ${table.postId}) IS NOT NULL`,
      ),
    )
    .groupBy(attributedExpr)
    .orderBy(desc(sql`COUNT(*)`));

  return limit !== undefined ? baseQuery.limit(limit) : baseQuery;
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
      ...buildTrafficBreakdownSelect(schema.postViews),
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
      ...buildTrafficBreakdownSelect(schema.pageViews),
    })
    .from(schema.pageViews)
    .where(buildDateRangeFilter(schema.pageViews.viewDate, startDate, endDate))
    .groupBy(schema.pageViews.viewDate)
    .orderBy(asc(schema.pageViews.viewDate));
}
