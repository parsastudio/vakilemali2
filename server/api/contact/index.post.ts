import { eq } from 'drizzle-orm';
import { detectDeviceType } from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { CreateInquiryInputSchema, InquiryCreatedDtoSchema } from '~/domain/contact';

export default defineEventHandler(async (event) => {
  const data = await readValidatedBody(
    event,
    CreateInquiryInputSchema,
    'لطفاً اطلاعات تماس را به درستی وارد کنید.',
  );

  await enforceRateLimit(event, {
    scope: 'contact-inquiry',
    identifier: data.phone,
    maxAttempts: 4,
    windowSeconds: 900,
    errorMessage: 'درخواست‌های شما بیش از حد مجاز بوده است. لطفاً ۱۵ دقیقه دیگر مجدداً تلاش کنید.',
  });

  const db = getDb();
  let validSourcePostId: number | null = null;
  if (data.sourcePostId !== null) {
    const [foundPost] = await db
      .select({ id: schema.posts.id })
      .from(schema.posts)
      .where(eq(schema.posts.id, data.sourcePostId))
      .limit(1);
    validSourcePostId = foundPost?.id ?? null;
  }

  const [inserted] = await db
    .insert(schema.contactInquiries)
    .values({
      name: data.name,
      phone: data.phone,
      subject: data.subject,
      message: data.message,
      ipAddress: resolveClientIp(event),
      sourcePostId: validSourcePostId,
      sourceChannel: data.sourceChannel ?? null,
      status: 'new',
    })
    .returning({ id: schema.contactInquiries.id });

  if (!inserted) {
    throw createError({ statusCode: 500, message: 'خطا در ثبت درخواست مشاوره.' });
  }

  const session = await getAdminSession(event);
  if (!session.authenticated) {
    void recordCtaConversion({
      eventDate: getTehranDateKey(new Date()),
      channel: 'contact_form',
      placement: 'contact_page',
      pageKey: 'contact',
      postId: null,
      attributedPostId: validSourcePostId,
      sourceChannel: data.sourceChannel ?? 'direct',
      deviceType: detectDeviceType(getHeader(event, 'user-agent')),
    }).catch(() => undefined);
  }

  return InquiryCreatedDtoSchema.parse({
    id: inserted.id,
    message: 'درخواست شما با موفقیت ثبت شد. کارشناسان ما در کوتاه‌ترین زمان با شما تماس می‌گیرند.',
  });
});
