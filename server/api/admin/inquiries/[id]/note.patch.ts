import { eq } from 'drizzle-orm';
import { UpdateInquiryNoteInputSchema } from '~/domain/contactAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const inquiryId = readPositiveIdParam(event, 'id', 'شناسه درخواست نامعتبر است.');
  const { adminNote } = await readValidatedBody(
    event,
    UpdateInquiryNoteInputSchema,
    'متن یادداشت نامعتبر است.',
  );

  const db = getDb();
  const [updated] = await db
    .update(schema.contactInquiries)
    .set({ adminNote })
    .where(eq(schema.contactInquiries.id, inquiryId))
    .returning({ id: schema.contactInquiries.id });

  if (!updated) {
    throw createError({ statusCode: 404, message: 'درخواست مورد نظر یافت نشد.' });
  }

  return {
    success: true,
    message: 'یادداشت پرونده ذخیره شد.',
  };
});
