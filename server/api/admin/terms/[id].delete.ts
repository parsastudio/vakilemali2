import { eq, inArray } from 'drizzle-orm';
import { collectDescendantIds } from '~/core/treeBuilder';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const termId = readPositiveIdParam(event, 'id', 'شناسه دسته‌بندی نامعتبر است.');

  const db = getDb();
  const affectedSlugs = await db.transaction(async (tx) => {
    const allTerms = await tx
      .select({ id: schema.terms.id, parentId: schema.terms.parentId })
      .from(schema.terms);

    if (!allTerms.some((t) => t.id === termId)) {
      return null;
    }

    const affectedTermIds = Array.from(collectDescendantIds(allTerms, [termId]));
    const connectedPosts = await tx
      .selectDistinct({ slug: schema.posts.slug })
      .from(schema.posts)
      .innerJoin(schema.postTerms, eq(schema.posts.id, schema.postTerms.postId))
      .where(inArray(schema.postTerms.termId, affectedTermIds));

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
