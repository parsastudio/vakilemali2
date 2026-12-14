import { TermPostLinkInputSchema } from '~/domain/termAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const termId = readPositiveIdParam(event, 'id', 'شناسه دسته‌بندی نامعتبر است.');
  const { postId } = await readValidatedBody(
    event,
    TermPostLinkInputSchema,
    'شناسه نوشته نامعتبر است.',
  );

  const db = getDb();
  await db
    .insert(schema.postTerms)
    .values({ termId, postId })
    .onConflictDoNothing();

  const postSlug = await getPostSlugById(postId);
  await invalidateForPostMutation({
    newSlug: postSlug,
    categoryIds: [termId],
  });

  return { success: true };
});
