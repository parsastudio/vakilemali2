import { and, desc, ilike } from 'drizzle-orm';
import { escapeLikePattern, normalizeText } from '~/core/normalize';
import { PositiveIdSchema, type SimplePostItemDto } from '~/domain/common';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawQuery = getQuery(event);
  const termIdParsed = PositiveIdSchema.safeParse(rawQuery.termId);
  const q = typeof rawQuery.q === 'string' ? normalizeText(rawQuery.q) : '';

  if (!termIdParsed.success || q.length < 2) {
    return { posts: [] };
  }

  const db = getDb();
  const rows = await db
    .select({
      id: schema.posts.id,
      title: schema.posts.title,
      slug: schema.posts.slug,
    })
    .from(schema.posts)
    .where(
      and(
        ilike(schema.posts.title, `%${escapeLikePattern(q)}%`),
        postMissingTermWhere(termIdParsed.data),
      ),
    )
    .orderBy(desc(schema.posts.createdAt))
    .limit(10);

  return {
    posts: rows satisfies SimplePostItemDto[],
  };
});
