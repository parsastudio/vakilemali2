import { eq } from 'drizzle-orm';
import { normalizeSlug, normalizeText } from '~/core/normalize';
import { UpsertTermInputSchema } from '~/domain/termAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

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
    .where(eq(schema.terms.slug, data.slug))
    .limit(1);

  if (duplicate) {
    throw createError({ statusCode: 409, message: 'این نامک (Slug) قبلاً ثبت شده است.' });
  }

  if (data.parentId !== null) {
    const [parent] = await db
      .select({ id: schema.terms.id })
      .from(schema.terms)
      .where(eq(schema.terms.id, data.parentId))
      .limit(1);

    if (!parent) {
      throw createError({ statusCode: 400, message: 'دسته‌بندی والد انتخاب‌شده وجود ندارد.' });
    }
  }

  const [created] = await db
    .insert(schema.terms)
    .values({
      name: data.name,
      slug: data.slug,
      parentId: data.parentId,
      ctaConfig: data.ctaConfig,
    })
    .returning({ id: schema.terms.id });

  await invalidateForTermMutation();

  return {
    success: true,
    termId: created?.id,
    message: 'دسته‌بندی جدید با موفقیت ایجاد شد.',
  };
});
