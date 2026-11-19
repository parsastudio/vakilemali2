import { and, eq, ne } from 'drizzle-orm';
import { normalizeInput, normalizeSlug, normalizeText } from '~/core/normalize';
import { wouldCreateTermCycle } from '~/core/treeBuilder';
import { PositiveIdSchema } from '~/domain/common';
import { UpsertTermInputSchema } from '~/domain/termAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه دسته‌بندی نامعتبر است.' });
  }
  const termId = idParsed.data;

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    throw createError({ statusCode: 400, message: 'بدنه درخواست نامعتبر است.' });
  }

  const name = typeof rawBody.name === 'string' ? normalizeText(rawBody.name) : '';
  const rawSlug = typeof rawBody.slug === 'string' ? normalizeInput(rawBody.slug) : '';
  const slug = rawSlug || normalizeSlug(name, 80);

  const parsed = UpsertTermInputSchema.safeParse({
    name,
    slug,
    parentId: rawBody.parentId ? rawBody.parentId : null,
  });

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'اطلاعات دسته‌بندی نامعتبر است.',
    });
  }

  const db = getDb();

  const [duplicate] = await db
    .select({ id: schema.terms.id })
    .from(schema.terms)
    .where(and(eq(schema.terms.slug, parsed.data.slug), ne(schema.terms.id, termId)))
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
    parsed.data.parentId !== null &&
    !allTerms.some((t) => t.id === parsed.data.parentId)
  ) {
    throw createError({ statusCode: 400, message: 'دسته‌بندی والد یافت نشد.' });
  }

  if (wouldCreateTermCycle(allTerms, termId, parsed.data.parentId)) {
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
      name: parsed.data.name,
      slug: parsed.data.slug,
      parentId: parsed.data.parentId,
    })
    .where(eq(schema.terms.id, termId));

  await invalidateForTermMutation(connectedPosts.map((p) => p.slug));

  return {
    success: true,
    message: 'دسته‌بندی با موفقیت ویرایش شد.',
  };
});
