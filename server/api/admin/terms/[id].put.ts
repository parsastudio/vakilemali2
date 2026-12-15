import { and, eq, ne } from 'drizzle-orm';
import { normalizeSlug, normalizeText } from '~/core/normalize';
import { wouldCreateTermCycle } from '~/core/treeBuilder';
import { UpsertTermInputSchema } from '~/domain/termAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const termId = readPositiveIdParam(event, 'id', 'شناسه دسته‌بندی نامعتبر است.');
  const rawBody = await readJsonBody(event);
  const name = typeof rawBody.name === 'string' ? normalizeText(rawBody.name) : '';
  const rawSlug = typeof rawBody.slug === 'string' ? rawBody.slug.trim() : '';

  const data = validateWithSchema(
    UpsertTermInputSchema,
    { ...rawBody, slug: rawSlug || normalizeSlug(name, 80) },
    'اطلاعات دسته‌بندی نامعتبر است.',
  );

  const db = getDb();

  const [duplicate] = await db
    .select({ id: schema.terms.id })
    .from(schema.terms)
    .where(and(eq(schema.terms.slug, data.slug), ne(schema.terms.id, termId)))
    .limit(1);

  if (duplicate) {
    throw createError({ statusCode: 409, message: 'این نامک (Slug) تکراری است.' });
  }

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

  const connectedPosts = await db
    .select({ slug: schema.posts.slug })
    .from(schema.posts)
    .innerJoin(schema.postTerms, eq(schema.posts.id, schema.postTerms.postId))
    .where(eq(schema.postTerms.termId, termId));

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
