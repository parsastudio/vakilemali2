import { eq } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const inquiryId = readPositiveIdParam(event, 'id', 'شناسه درخواست نامعتبر است.');

  const db = getDb();
  const deleted = await db
    .delete(schema.contactInquiries)
    .where(eq(schema.contactInquiries.id, inquiryId))
    .returning({ id: schema.contactInquiries.id });

  if (deleted.length === 0) {
    throw createError({ statusCode: 404, message: 'درخواست مورد نظر یافت نشد.' });
  }

  return {
    success: true,
    message: 'درخواست با موفقیت حذف شد.',
  };
});
