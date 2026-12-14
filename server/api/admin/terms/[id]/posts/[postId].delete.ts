import { and, eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const termId = readPositiveIdParam(event, 'id', 'شناسه‌های ارسالی نامعتبر است.');
  const postId = readPositiveIdParam(event, 'postId', 'شناسه‌های ارسالی نامعتبر است.');

  const db = getDb();
  await db
    .delete(schema.postTerms)
    .where(
      and(
        eq(schema.postTerms.termId, termId),
        eq(schema.postTerms.postId, postId),
      ),
    );

  const postSlug = await getPostSlugById(postId);
  await invalidateForPostMutation({
    oldSlug: postSlug,
    categoryIds: [termId],
  });

  return { success: true };
});
