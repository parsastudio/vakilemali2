import { eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';
import { invalidatePublicContentCaches } from '../../../utils/cache';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه دسته‌بندی نامعتبر است.' });
  }
  const termId = idParsed.data;

  const db = getDb();
  const deleted = await db.transaction(async (tx) => {
    await tx
      .update(schema.terms)
      .set({ parentId: null })
      .where(eq(schema.terms.parentId, termId));

    const rows = await tx
      .delete(schema.terms)
      .where(eq(schema.terms.id, termId))
      .returning({ id: schema.terms.id });

    return rows.length > 0;
  });

  if (!deleted) {
    throw createError({ statusCode: 404, message: 'دسته‌بندی مورد نظر یافت نشد.' });
  }

  await invalidatePublicContentCaches();

  return {
    success: true,
    message: 'دسته‌بندی با موفقیت حذف شد.',
  };
});
