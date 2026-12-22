import { and, asc, desc, ilike, or, sql } from 'drizzle-orm';
import { escapeLikePattern } from '~/core/normalize';
import { PostSearchQuerySchema } from '~/domain/post';

export default defineEventHandler(async (event) => {
  const { q, page, limit } = validateWithSchema(
    PostSearchQuerySchema,
    getQuery(event),
    'پارامتر جستجو نامعتبر است.',
  );
  if (q.length < 2) {
    return { posts: [] };
  }

  await enforceRateLimit(event, {
    scope: 'public-search',
    identifier: 'global',
    maxAttempts: 40,
    windowSeconds: 60,
    errorMessage: 'تعداد درخواست‌های جستجوی شما بیش از حد مجاز است. لطفاً لحظاتی صبر کنید.',
  });

  const pattern = `%${escapeLikePattern(q)}%`;
  const offset = (page - 1) * limit;
  const db = getDb();

  const priorityExpr = sql<number>`CASE WHEN ${schema.posts.title} ILIKE ${pattern} THEN 1 ELSE 2 END`;

  const rows = await db
    .select({
      id: schema.posts.id,
      title: schema.posts.title,
      slug: schema.posts.slug,
      excerpt: schema.posts.excerpt,
      thumbnail: schema.posts.thumbnail,
    })
    .from(schema.posts)
    .where(
      and(
        publishedMainPostWhere(),
        or(ilike(schema.posts.title, pattern), ilike(schema.posts.content, pattern)),
      ),
    )
    .orderBy(asc(priorityExpr), desc(schema.posts.createdAt))
    .limit(limit)
    .offset(offset);

  if (page === 1) {
    void recordSearchQueryLog(event, q, rows.length).catch((error) => {
      logServerError('analytics.search_log_failed', error, {
        resultCount: rows.length,
      });
    });
  }

  return {
    posts: rows.map(toPostSearchResultDto),
  };
});
