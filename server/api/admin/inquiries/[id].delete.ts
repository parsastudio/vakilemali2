import { eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه درخواست نامعتبر است.' });
  }

  const db = getDb();
  const deleted = await db
    .delete(schema.contactInquiries)
    .where(eq(schema.contactInquiries.id, idParsed.data))
    .returning({ id: schema.contactInquiries.id });

  if (deleted.length === 0) {
    throw createError({ statusCode: 404, message: 'درخواست مورد نظر یافت نشد.' });
  }

  return {
    success: true,
    message: 'درخواست با موفقیت حذف شد.',
  };
});
