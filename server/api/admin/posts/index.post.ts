import { normalizeWordPressHtml } from '#server/utils/htmlProcessor';
import { UpsertPostInputSchema } from '~/domain/postAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawBody = await readJsonBody(event);
  const data = validateWithSchema(
    UpsertPostInputSchema,
    resolveBodyWithFallbackSlug(rawBody, 'title', 60),
    'اطلاعات نوشته نامعتبر است.',
  );

  const cleanContent = sanitizeArticleHtml(normalizeWordPressHtml(data.content));
  if (!cleanContent.trim()) {
    throw createError({
      statusCode: 400,
      message: 'محتوای اصلی نوشته نمی‌تواند خالی باشد.',
    });
  }

  await ensureUniqueEntitySlug(
    'post',
    data.slug,
    undefined,
    'این نامک (Slug) قبلاً برای نوشته دیگری ثبت شده است.',
  );

  const db = getDb();

  const createdId = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(schema.posts)
      .values({
        title: data.title,
        slug: data.slug,
        content: cleanContent,
        excerpt: data.excerpt,
        thumbnail: data.thumbnail,
        status: data.status,
        videoLink: data.videoLink,
        redirectUrl: data.redirectUrl,
        ctaMode: data.ctaMode,
        ctaOverride: data.ctaOverride,
        type: 'post',
      })
      .returning({ id: schema.posts.id });

    if (!inserted) {
      throw new Error('Failed to create post');
    }

    await insertUniquePostTerms(tx, inserted.id, data.categoryIds);
    return inserted.id;
  });

  await invalidateForPostMutation({
    postId: createdId,
    newSlug: data.slug,
    categoryIds: data.categoryIds,
  });

  return {
    success: true,
    postId: createdId,
    message: 'نوشته جدید با موفقیت ایجاد شد.',
  };
});
