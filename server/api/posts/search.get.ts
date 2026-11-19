import { and, asc, desc, ilike, or, sql } from 'drizzle-orm';
import { normalizeText } from '~/core/normalize';
import { PostSearchQuerySchema } from '~/domain/post';
import { getDb, schema } from '../../db';
import { toPostSearchResultDto } from '../../utils/dto';
import { publishedMainPostWhere } from '../../utils/postFilters';

export default defineEventHandler(async (event) => {
  const rawQuery = getQuery(event);
  const parsed = PostSearchQuerySchema.safeParse({
    q: typeof rawQuery.q === 'string' ? normalizeText(rawQuery.q) : '',
    page: rawQuery.page,
    limit: rawQuery.limit,
  });

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: 'پارامتر جستجو نامعتبر است.',
    });
  }

  const { q, page, limit } = parsed.data;
  if (q.length < 2) {
    return { posts: [] };
  }

  const pattern = `%${q}%`;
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

  return {
    posts: rows.map(toPostSearchResultDto),
  };
});
