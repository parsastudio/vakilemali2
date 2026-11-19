import { eq } from 'drizzle-orm';
import { normalizeInput, normalizeSlug, normalizeText } from '~/core/normalize';
import { UpsertTermInputSchema } from '~/domain/termAdmin';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';
import { invalidatePublicContentCaches } from '../../../utils/cache';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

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
    .where(eq(schema.terms.slug, parsed.data.slug))
    .limit(1);

  if (duplicate) {
    throw createError({ statusCode: 409, message: 'این نامک (Slug) قبلاً ثبت شده است.' });
  }

  if (parsed.data.parentId !== null) {
    const [parent] = await db
      .select({ id: schema.terms.id })
      .from(schema.terms)
      .where(eq(schema.terms.id, parsed.data.parentId))
      .limit(1);

    if (!parent) {
      throw createError({ statusCode: 400, message: 'دسته‌بندی والد انتخاب‌شده وجود ندارد.' });
    }
  }

  const [created] = await db
    .insert(schema.terms)
    .values({
      name: parsed.data.name,
      slug: parsed.data.slug,
      parentId: parsed.data.parentId,
    })
    .returning({ id: schema.terms.id });

  await invalidatePublicContentCaches();

  return {
    success: true,
    termId: created?.id,
    message: 'دسته‌بندی جدید با موفقیت ایجاد شد.',
  };
});
