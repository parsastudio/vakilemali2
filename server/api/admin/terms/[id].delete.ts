import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const termId = readPositiveIdParam(event, 'id', 'شناسه دسته‌بندی نامعتبر است.');

  const db = getDb();
  const affectedSlugs = await db.transaction(async (tx) => {
    const connectedPosts = await tx
      .select({ slug: schema.posts.slug })
      .from(schema.posts)
      .innerJoin(schema.postTerms, eq(schema.posts.id, schema.postTerms.postId))
      .where(eq(schema.postTerms.termId, termId));

    await tx
      .update(schema.terms)
      .set({ parentId: null })
      .where(eq(schema.terms.parentId, termId));

    const rows = await tx
      .delete(schema.terms)
      .where(eq(schema.terms.id, termId))
      .returning({ id: schema.terms.id });

    if (rows.length === 0) {
      return null;
    }

    return connectedPosts.map((p) => p.slug);
  });

  if (affectedSlugs === null) {
    throw createError({ statusCode: 404, message: 'دسته‌بندی مورد نظر یافت نشد.' });
  }

  await invalidateForTermMutation(affectedSlugs);

  return {
    success: true,
    message: 'دسته‌بندی با موفقیت حذف شد.',
  };
});
