import { eq } from 'drizzle-orm';
import { UpdateInquiryQualityInputSchema } from '~/domain/contactAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const inquiryId = readPositiveIdParam(event, 'id', 'شناسه درخواست نامعتبر است.');
  const { leadQuality } = await readValidatedBody(
    event,
    UpdateInquiryQualityInputSchema,
    'کیفیت لید انتخاب‌شده نامعتبر است.',
  );

  const db = getDb();
  const [updated] = await db
    .update(schema.contactInquiries)
    .set({ leadQuality })
    .where(eq(schema.contactInquiries.id, inquiryId))
    .returning({ id: schema.contactInquiries.id });

  if (!updated) {
    throw createError({ statusCode: 404, message: 'درخواست مورد نظر یافت نشد.' });
  }

  return {
    success: true,
    message: 'برچسب کیفیت لید به‌روزرسانی شد.',
  };
});
