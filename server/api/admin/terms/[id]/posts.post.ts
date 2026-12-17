import { eq } from 'drizzle-orm';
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
  const [[term], [post]] = await Promise.all([
    db
      .select({ id: schema.terms.id })
      .from(schema.terms)
      .where(eq(schema.terms.id, termId))
      .limit(1),
    db
      .select({ id: schema.posts.id, slug: schema.posts.slug })
      .from(schema.posts)
      .where(eq(schema.posts.id, postId))
      .limit(1),
  ]);

  if (!term) {
    throw createError({ statusCode: 404, message: 'دسته‌بندی مورد نظر یافت نشد.' });
  }

  if (!post) {
    throw createError({ statusCode: 404, message: 'نوشته مورد نظر یافت نشد.' });
  }

  await db
    .insert(schema.postTerms)
    .values({ termId, postId })
    .onConflictDoNothing();

  await invalidateForPostMutation({
    newSlug: post.slug,
    categoryIds: [termId],
  });

  return { success: true };
});
