import { and, eq, ne } from 'drizzle-orm';
import { normalizeInput, normalizeText } from '~/core/normalize';
import { hasPostChanged } from '~/core/postDirtyCheck';
import { PositiveIdSchema } from '~/domain/common';
import { UpsertPostInputSchema } from '~/domain/postAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه نوشته نامعتبر است.' });
  }
  const postId = idParsed.data;

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    throw createError({ statusCode: 400, message: 'بدنه درخواست نامعتبر است.' });
  }

  const parsed = UpsertPostInputSchema.safeParse({
    title: typeof rawBody.title === 'string' ? normalizeText(rawBody.title) : '',
    slug: typeof rawBody.slug === 'string' ? normalizeInput(rawBody.slug) : '',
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
    .where(and(eq(schema.posts.slug, parsed.data.slug), ne(schema.posts.id, postId)))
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
        approved: current.approved,
        videoLink: current.videoLink,
        redirectUrl: current.redirectUrl,
        categoryIds: currentCategoryIds,
      },
      parsed.data,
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
        title: parsed.data.title,
        slug: parsed.data.slug,
        content: parsed.data.content,
        excerpt: parsed.data.excerpt,
        thumbnail: parsed.data.thumbnail,
        status: parsed.data.status,
        approved: parsed.data.approved,
        videoLink: parsed.data.videoLink,
        redirectUrl: parsed.data.redirectUrl,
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
      changed: true,
      oldSlug: current.slug,
      affectedCategoryIds: Array.from(new Set([...currentCategoryIds, ...uniqueCats])),
    };
  });

  if (result.changed) {
    await invalidateForPostMutation({
      oldSlug: result.oldSlug,
      newSlug: parsed.data.slug,
      categoryIds: result.affectedCategoryIds,
    });
  }

  return {
    success: true,
    changed: result.changed,
    message: result.changed ? 'پست با موفقیت به‌روزرسانی شد.' : 'هیچ تغییری اعمال نشد.',
  };
});
