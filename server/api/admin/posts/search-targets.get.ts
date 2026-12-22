import { desc, ilike } from 'drizzle-orm';
import { escapeLikePattern, normalizeText } from '~/core/normalize';
import type { SimplePostItemDto } from '~/domain/common';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawQ = getQuery(event).q;
  const q = typeof rawQ === 'string' ? normalizeText(rawQ) : '';
  if (q.length < 2) {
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
    .where(ilike(schema.posts.title, `%${escapeLikePattern(q)}%`))
    .orderBy(desc(schema.posts.createdAt))
    .limit(10);

  return {
    posts: rows satisfies SimplePostItemDto[],
  };
});
