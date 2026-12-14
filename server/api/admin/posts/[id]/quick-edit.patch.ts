import { and, eq, ne } from 'drizzle-orm';
import { normalizeInput, normalizeText } from '~/core/normalize';
import { PositiveIdSchema } from '~/domain/common';
import { QuickEditPostInputSchema } from '~/domain/postAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه نوشته نامعتبر است.' });
  }
  const postId = idParsed.data;

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    throw createError({ statusCode: 400, message: 'اطلاعات ارسالی نامعتبر است.' });
  }

  const parsed = QuickEditPostInputSchema.safeParse({
    title: typeof rawBody.title === 'string' ? normalizeText(rawBody.title) : '',
    slug: typeof rawBody.slug === 'string' ? normalizeInput(rawBody.slug) : '',
    status: rawBody.status,
    categoryIds: Array.isArray(rawBody.categoryIds) ? rawBody.categoryIds.map(Number) : [],
  });

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'اطلاعات ویرایش سریع نامعتبر است.',
    });
  }

  const db = getDb();

  const [duplicate] = await db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(and(eq(schema.posts.slug, parsed.data.slug), ne(schema.posts.id, postId)))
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
        title: parsed.data.title,
        slug: parsed.data.slug,
        status: parsed.data.status,
        updatedAt: new Date(),
      })
      .where(eq(schema.posts.id, postId));

    await tx.delete(schema.postTerms).where(eq(schema.postTerms.postId, postId));
    const uniqueCats = Array.from(new Set(parsed.data.categoryIds));
    if (uniqueCats.length > 0) {
      await tx.insert(schema.postTerms).values(
        uniqueCats.map((termId) => ({
          postId,
          termId,
        })),
      );
    }

    return {
      oldSlug: existing.slug,
      affectedCategoryIds: Array.from(new Set([...prevTerms.map((t) => t.termId), ...uniqueCats])),
    };
  });

  await invalidateForPostMutation({
    postId,
    oldSlug: mutationInfo.oldSlug,
    newSlug: parsed.data.slug,
    categoryIds: mutationInfo.affectedCategoryIds,
  });

  return {
    success: true,
    message: 'ویرایش سریع با موفقیت انجام شد.',
  };
});
