import { eq } from 'drizzle-orm';
import { sanitizeAndRequirePostContent } from '#server/utils/htmlProcessor';
import { hasContentTextChanged, hasPostChanged } from '~/core/postDirtyCheck';
import { UpsertPostInputSchema } from '~/domain/postAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const postId = readPositiveIdParam(event, 'id', 'شناسه نوشته نامعتبر است.');
  const data = await readValidatedBody(
    event,
    UpsertPostInputSchema,
    'اطلاعات نوشته نامعتبر است.',
  );

  const normalizedData = { ...data, content: sanitizeAndRequirePostContent(data.content) };

  await ensureUniqueEntitySlug(
    'post',
    data.slug,
    postId,
    'این نامک (Slug) قبلاً برای نوشته دیگری استفاده شده است.',
  );

  const db = getDb();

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

    const contentTextChanged = hasContentTextChanged(current.content, normalizedData.content);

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
        ...(contentTextChanged ? { updatedAt: new Date() } : {}),
      })
      .where(eq(schema.posts.id, postId));

    const affectedCategoryIds = await replacePostTerms(
      tx,
      postId,
      currentCategoryIds,
      data.categoryIds,
    );

    return {
      changed: true,
      oldSlug: current.slug,
      affectedCategoryIds,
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
