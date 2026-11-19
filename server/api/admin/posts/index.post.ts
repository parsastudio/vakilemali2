import { eq } from 'drizzle-orm';
import { normalizeInput, normalizeSlug, normalizeText } from '~/core/normalize';
import { UpsertPostInputSchema } from '~/domain/postAdmin';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';
import { invalidatePublicContentCaches } from '../../../utils/cache';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    throw createError({ statusCode: 400, message: 'بدنه درخواست نامعتبر است.' });
  }

  const rawTitle = typeof rawBody.title === 'string' ? normalizeText(rawBody.title) : '';
  const rawSlug = typeof rawBody.slug === 'string' ? normalizeInput(rawBody.slug) : '';

  const parsed = UpsertPostInputSchema.safeParse({
    title: rawTitle,
    slug: rawSlug || normalizeSlug(rawTitle, 60),
    content: typeof rawBody.content === 'string' ? rawBody.content : '',
    excerpt: typeof rawBody.excerpt === 'string' ? normalizeText(rawBody.excerpt) : null,
    thumbnail: typeof rawBody.thumbnail === 'string' ? rawBody.thumbnail.trim() : null,
    status: rawBody.status,
    approved: Boolean(rawBody.approved),
    videoLink: typeof rawBody.videoLink === 'string' ? rawBody.videoLink : null,
    redirectUrl: typeof rawBody.redirectUrl === 'string' ? rawBody.redirectUrl.trim() : null,
    categoryIds: Array.isArray(rawBody.categoryIds) ? rawBody.categoryIds.map(Number) : [],
  });

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'اطلاعات نوشته نامعتبر است.',
    });
  }

  const db = getDb();
  const [duplicate] = await db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(eq(schema.posts.slug, parsed.data.slug))
    .limit(1);

  if (duplicate) {
    throw createError({
      statusCode: 409,
      message: 'این نامک (Slug) قبلاً برای نوشته دیگری ثبت شده است.',
    });
  }

  const now = new Date();
  const createdId = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(schema.posts)
      .values({
        title: parsed.data.title,
        slug: parsed.data.slug,
        content: parsed.data.content,
        excerpt: parsed.data.excerpt,
        thumbnail: parsed.data.thumbnail,
        status: parsed.data.status,
        approved: parsed.data.approved,
        videoLink: parsed.data.videoLink,
        redirectUrl: parsed.data.redirectUrl,
        type: 'post',
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: schema.posts.id });

    if (!inserted) {
      throw new Error('Failed to create post');
    }

    const uniqueCats = Array.from(new Set(parsed.data.categoryIds));
    if (uniqueCats.length > 0) {
      await tx.insert(schema.postTerms).values(
        uniqueCats.map((termId) => ({
          postId: inserted.id,
          termId,
        })),
      );
    }

    return inserted.id;
  });

  await invalidatePublicContentCaches();

  return {
    success: true,
    postId: createdId,
    message: 'نوشته جدید با موفقیت ایجاد شد.',
  };
});
