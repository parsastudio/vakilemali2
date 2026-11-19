import { eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';
import { UpdateInquiryStatusInputSchema } from '~/domain/contactAdmin';
import { getDb, schema } from '../../../../db';
import { requireAdmin } from '../../../../utils/auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه درخواست نامعتبر است.' });
  }

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  const parsed = UpdateInquiryStatusInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'وضعیت انتخاب‌شده نامعتبر است.' });
  }

  const db = getDb();
  const [updated] = await db
    .update(schema.contactInquiries)
    .set({ status: parsed.data.status })
    .where(eq(schema.contactInquiries.id, idParsed.data))
    .returning({ id: schema.contactInquiries.id });

  if (!updated) {
    throw createError({ statusCode: 404, message: 'درخواست مورد نظر یافت نشد.' });
  }

  return {
    success: true,
    message: 'وضعیت درخواست به‌روزرسانی شد.',
  };
});
