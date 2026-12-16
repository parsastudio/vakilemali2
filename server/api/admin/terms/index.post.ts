import { eq } from 'drizzle-orm';
import { UpsertTermInputSchema } from '~/domain/termAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawBody = await readJsonBody(event);
  const data = validateWithSchema(
    UpsertTermInputSchema,
    resolveBodyWithFallbackSlug(rawBody, 'name', 80),
    'اطلاعات دسته‌بندی نامعتبر است.',
  );

  await ensureUniqueEntitySlug('term', data.slug, undefined, 'این نامک (Slug) قبلاً ثبت شده است.');

  const db = getDb();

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
