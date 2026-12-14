import { desc, eq } from 'drizzle-orm';
import { SimplePostItemDtoSchema } from '~/domain/common';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const termId = readPositiveIdParam(event, 'id', 'شناسه دسته‌بندی نامعتبر است.');

  const db = getDb();
  const rows = await db
    .select({
      id: schema.posts.id,
      title: schema.posts.title,
      slug: schema.posts.slug,
    })
    .from(schema.posts)
    .innerJoin(schema.postTerms, eq(schema.posts.id, schema.postTerms.postId))
    .where(eq(schema.postTerms.termId, termId))
    .orderBy(desc(schema.posts.createdAt))
    .limit(50);

  return {
    posts: rows.map((r) => SimplePostItemDtoSchema.parse(r)),
  };
});
