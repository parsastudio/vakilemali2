import { and, eq, ne } from 'drizzle-orm';
import { QuickEditPostInputSchema } from '~/domain/postAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const postId = readPositiveIdParam(event, 'id', 'شناسه نوشته نامعتبر است.');
  const data = await readValidatedBody(
    event,
    QuickEditPostInputSchema,
    'اطلاعات ویرایش سریع نامعتبر است.',
  );

  const db = getDb();

  const [duplicate] = await db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(and(eq(schema.posts.slug, data.slug), ne(schema.posts.id, postId)))
    .limit(1);

  if (duplicate) {
    throw createError({ statusCode: 409, message: 'نامک انتخاب‌شده تکراری است.' });
  }

  const mutationInfo = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: schema.posts.id, slug: schema.posts.slug })
      .from(schema.posts)
      .where(eq(schema.posts.id, postId))
      .limit(1);

    if (!existing) {
      throw createError({ statusCode: 404, message: 'نوشته یافت نشد.' });
    }

    const prevTerms = await tx
      .select({ termId: schema.postTerms.termId })
      .from(schema.postTerms)
      .where(eq(schema.postTerms.postId, postId));

    await tx
      .update(schema.posts)
      .set({
        title: data.title,
        slug: data.slug,
        status: data.status,
        updatedAt: new Date(),
      })
      .where(eq(schema.posts.id, postId));

    await tx.delete(schema.postTerms).where(eq(schema.postTerms.postId, postId));
    const uniqueCats = await insertUniquePostTerms(tx, postId, data.categoryIds);

    return {
      oldSlug: existing.slug,
      affectedCategoryIds: Array.from(new Set([...prevTerms.map((t) => t.termId), ...uniqueCats])),
    };
  });

  await invalidateForPostMutation({
    postId,
    oldSlug: mutationInfo.oldSlug,
    newSlug: data.slug,
    categoryIds: mutationInfo.affectedCategoryIds,
  });

  return {
    success: true,
    message: 'ویرایش سریع با موفقیت انجام شد.',
  };
});
