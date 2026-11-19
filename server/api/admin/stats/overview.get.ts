import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { getTehranDateKey } from '~/core/date';
import { aggregateJalaliContentTrend, shiftTehranDateKey } from '~/core/statsUtils';
import { DashboardOverviewDtoSchema } from '~/domain/stats';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';
import { publishedMainPostWhere } from '../../../utils/postFilters';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = getDb();
  const tehranToday = getTehranDateKey(new Date());
  const monthStart = shiftTehranDateKey(tehranToday, -30);

  const [
    [totalPostsRow],
    [totalViewsRow],
    [todayViewsRow],
    [approvedCommentsRow],
    [pendingCommentsRow],
    mainPostDates,
    categoryRows,
    topAllTimeRows,
    topMonthRows,
    topDayRows,
    recentCommentRows,
  ] = await Promise.all([
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.posts)
      .where(publishedMainPostWhere()),
    db
      .select({ total: sql<number>`COALESCE(SUM(${schema.posts.viewCount}), 0)::int` })
      .from(schema.posts)
      .where(eq(schema.posts.status, 'published')),
    db
      .select({ total: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int` })
      .from(schema.postViews)
      .where(eq(schema.postViews.viewDate, tehranToday)),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.comments)
      .where(eq(schema.comments.status, 'approved')),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.comments)
      .where(eq(schema.comments.status, 'pending')),
    db
      .select({ createdAt: schema.posts.createdAt })
      .from(schema.posts)
      .where(publishedMainPostWhere()),
    db
      .select({
        id: schema.terms.id,
        name: schema.terms.name,
        slug: schema.terms.slug,
        postCount: sql<number>`COUNT(${schema.posts.id})::int`,
        totalViews: sql<number>`COALESCE(SUM(${schema.posts.viewCount}), 0)::int`,
      })
      .from(schema.terms)
      .leftJoin(schema.postTerms, eq(schema.terms.id, schema.postTerms.termId))
      .leftJoin(
        schema.posts,
        and(eq(schema.postTerms.postId, schema.posts.id), eq(schema.posts.status, 'published')),
      )
      .groupBy(schema.terms.id)
      .orderBy(desc(sql`COALESCE(SUM(${schema.posts.viewCount}), 0)`)),
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        views: schema.posts.viewCount,
      })
      .from(schema.posts)
      .where(and(eq(schema.posts.status, 'published'), sql`${schema.posts.viewCount} > 0`))
      .orderBy(desc(schema.posts.viewCount))
      .limit(5),
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
      })
      .from(schema.postViews)
      .innerJoin(schema.posts, eq(schema.postViews.postId, schema.posts.id))
      .where(and(gte(schema.postViews.viewDate, monthStart), eq(schema.posts.status, 'published')))
      .groupBy(schema.posts.id)
      .orderBy(desc(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0)`))
      .limit(5),
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        views: sql<number>`COALESCE(SUM(${schema.postViews.viewCount}), 0)::int`,
      })
      .from(schema.postViews)
      .innerJoin(schema.posts, eq(schema.postViews.postId, schema.posts.id))
      .where(and(eq(schema.postViews.viewDate, tehranToday), eq(schema.posts.status, 'published')))
      .groupBy(schema.posts.id)
      .orderBy(desc(sql`COALESCE(SUM(${schema.postViews.viewCount}), 0)`))
      .limit(5),
    db
      .select({
        id: schema.comments.id,
        authorName: schema.comments.authorName,
        content: schema.comments.content,
        createdAt: schema.comments.createdAt,
        postTitle: schema.posts.title,
        postSlug: schema.posts.slug,
      })
      .from(schema.comments)
      .innerJoin(schema.posts, eq(schema.comments.postId, schema.posts.id))
      .where(eq(schema.comments.status, 'approved'))
      .orderBy(desc(schema.comments.createdAt))
      .limit(3),
  ]);

  return DashboardOverviewDtoSchema.parse({
    kpis: {
      totalPosts: totalPostsRow?.total ?? 0,
      todayViews: todayViewsRow?.total ?? 0,
      totalViews: totalViewsRow?.total ?? 0,
      approvedComments: approvedCommentsRow?.total ?? 0,
      pendingComments: pendingCommentsRow?.total ?? 0,
    },
    contentTrend: aggregateJalaliContentTrend(mainPostDates.map((r) => r.createdAt)),
    categoryPerformance: categoryRows.map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      postCount: cat.postCount,
      totalViews: cat.totalViews,
      avgViews: cat.postCount > 0 ? Math.round(cat.totalViews / cat.postCount) : 0,
    })),
    topPosts: {
      day: topDayRows,
      month: topMonthRows,
      allTime: topAllTimeRows,
    },
    recentComments: recentCommentRows.map((c) => ({
      id: c.id,
      authorName: c.authorName,
      contentSnippet: c.content.length > 75 ? `${c.content.slice(0, 75)}...` : c.content,
      postTitle: c.postTitle,
      postSlug: c.postSlug,
      createdAt: c.createdAt.toISOString(),
    })),
  });
});
