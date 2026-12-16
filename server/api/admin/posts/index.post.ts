import { eq } from 'drizzle-orm';
import { normalizeWordPressHtml } from '~/core/htmlProcessor';
import { normalizeSlug, normalizeText } from '~/core/normalize';
import { UpsertPostInputSchema } from '~/domain/postAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawBody = await readJsonBody(event);
  const rawTitle = typeof rawBody.title === 'string' ? normalizeText(rawBody.title) : '';
  const rawSlug = typeof rawBody.slug === 'string' ? rawBody.slug.trim() : '';

  const data = validateWithSchema(
    UpsertPostInputSchema,
    { ...rawBody, slug: rawSlug || normalizeSlug(rawTitle, 60) },
    'اطلاعات نوشته نامعتبر است.',
  );

  const cleanContent = sanitizeArticleHtml(normalizeWordPressHtml(data.content));
  if (!cleanContent.trim()) {
    throw createError({
      statusCode: 400,
      message: 'محتوای اصلی نوشته نمی‌تواند خالی باشد.',
    });
  }

  const db = getDb();
  const [duplicate] = await db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(eq(schema.posts.slug, data.slug))
    .limit(1);

  if (duplicate) {
    throw createError({
      statusCode: 409,
      message: 'این نامک (Slug) قبلاً برای نوشته دیگری ثبت شده است.',
    });
  }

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
