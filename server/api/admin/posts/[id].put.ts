import { and, eq, ne } from 'drizzle-orm';
import { normalizeWordPressHtml } from '~/core/htmlProcessor';
import { hasPostChanged } from '~/core/postDirtyCheck';
import { UpsertPostInputSchema } from '~/domain/postAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const postId = readPositiveIdParam(event, 'id', 'شناسه نوشته نامعتبر است.');
  const data = await readValidatedBody(
    event,
    UpsertPostInputSchema,
    'اطلاعات نوشته نامعتبر است.',
  );

  const cleanContent = sanitizeArticleHtml(normalizeWordPressHtml(data.content));
  if (!cleanContent.trim()) {
    throw createError({
      statusCode: 400,
      message: 'محتوای اصلی نوشته نمی‌تواند خالی باشد.',
    });
  }
  const normalizedData = { ...data, content: cleanContent };

  const db = getDb();

  const [duplicate] = await db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(and(eq(schema.posts.slug, data.slug), ne(schema.posts.id, postId)))
    .limit(1);

  if (duplicate) {
    throw createError({
      statusCode: 409,
      message: 'این نامک (Slug) قبلاً برای نوشته دیگری استفاده شده است.',
    });
  }

  const result = await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(schema.posts)
      .where(eq(schema.posts.id, postId))
      .limit(1);

    if (!current) {
      throw createError({ statusCode: 404, message: 'نوشته مورد نظر یافت نشد.' });
    }

    const currentTermRows = await tx
      .select({ termId: schema.postTerms.termId })
      .from(schema.postTerms)
      .where(eq(schema.postTerms.postId, postId));

    const currentCategoryIds = currentTermRows.map((t) => t.termId);

    const changed = hasPostChanged(
      {
        title: current.title,
        slug: current.slug,
        content: current.content,
        excerpt: current.excerpt,
        thumbnail: current.thumbnail,
        status: current.status,
        videoLink: current.videoLink,
        redirectUrl: current.redirectUrl,
        categoryIds: currentCategoryIds,
        ctaMode: current.ctaMode,
        ctaOverride: current.ctaOverride ?? null,
      },
      normalizedData,
    );

    if (!changed) {
      return {
        changed: false,
        oldSlug: current.slug,
        affectedCategoryIds: currentCategoryIds,
      };
    }

    await tx
      .update(schema.posts)
      .set({
        title: normalizedData.title,
        slug: normalizedData.slug,
        content: normalizedData.content,
        excerpt: normalizedData.excerpt,
        thumbnail: data.thumbnail,
        status: data.status,
        videoLink: data.videoLink,
        redirectUrl: data.redirectUrl,
        ctaMode: data.ctaMode,
        ctaOverride: data.ctaOverride,
        updatedAt: new Date(),
      })
      .where(eq(schema.posts.id, postId));

    await tx.delete(schema.postTerms).where(eq(schema.postTerms.postId, postId));
    const uniqueCats = await insertUniquePostTerms(tx, postId, data.categoryIds);

    return {
      changed: true,
      oldSlug: current.slug,
      affectedCategoryIds: Array.from(new Set([...currentCategoryIds, ...uniqueCats])),
    };
  });

  if (result.changed) {
    await invalidateForPostMutation({
      postId,
      oldSlug: result.oldSlug,
      newSlug: data.slug,
      categoryIds: result.affectedCategoryIds,
    });
  }

  return {
    success: true,
    message: result.changed ? 'پست با موفقیت به‌روزرسانی شد.' : 'هیچ تغییری اعمال نشد.',
  };
});
