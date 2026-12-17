import { eq, inArray } from 'drizzle-orm';
import { collectDescendantIds, wouldCreateTermCycle } from '~/core/treeBuilder';
import { UpsertTermInputSchema } from '~/domain/termAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const termId = readPositiveIdParam(event, 'id', 'شناسه دسته‌بندی نامعتبر است.');
  const rawBody = await readJsonBody(event);
  const data = validateWithSchema(
    UpsertTermInputSchema,
    resolveBodyWithFallbackSlug(rawBody, 'name', 80),
    'اطلاعات دسته‌بندی نامعتبر است.',
  );

  await ensureUniqueEntitySlug('term', data.slug, termId, 'این نامک (Slug) تکراری است.');

  const db = getDb();

  const allTerms = await db
    .select({ id: schema.terms.id, parentId: schema.terms.parentId })
    .from(schema.terms);

  if (!allTerms.some((t) => t.id === termId)) {
    throw createError({ statusCode: 404, message: 'دسته‌بندی یافت نشد.' });
  }

  if (
    data.parentId !== null &&
    !allTerms.some((t) => t.id === data.parentId)
  ) {
    throw createError({ statusCode: 400, message: 'دسته‌بندی والد یافت نشد.' });
  }

  if (wouldCreateTermCycle(allTerms, termId, data.parentId)) {
    throw createError({
      statusCode: 400,
      message: 'انتخاب این والد باعث ایجاد حلقه در ساختار درختی می‌شود.',
    });
  }

  const affectedTermIds = Array.from(collectDescendantIds(allTerms, [termId]));
  const connectedPosts = await db
    .selectDistinct({ slug: schema.posts.slug })
    .from(schema.posts)
    .innerJoin(schema.postTerms, eq(schema.posts.id, schema.postTerms.postId))
    .where(inArray(schema.postTerms.termId, affectedTermIds));

  await db
    .update(schema.terms)
    .set({
      name: data.name,
      slug: data.slug,
      parentId: data.parentId,
      ctaConfig: data.ctaConfig,
    })
    .where(eq(schema.terms.id, termId));

  await invalidateForTermMutation(connectedPosts.map((p) => p.slug));

  return {
    success: true,
    message: 'دسته‌بندی با موفقیت ویرایش شد.',
  };
});
