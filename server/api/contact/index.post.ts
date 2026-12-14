import { eq } from 'drizzle-orm';
import { detectDeviceType } from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { normalizeInput, normalizePhoneNumber, normalizeText } from '~/core/normalize';
import { CreateInquiryInputSchema, InquiryCreatedDtoSchema } from '~/domain/contact';

export default defineEventHandler(async (event) => {
  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    throw createError({ statusCode: 400, message: 'اطلاعات فرم نامعتبر است.' });
  }

  const normalizedPayload = {
    name: typeof rawBody.name === 'string' ? normalizeInput(rawBody.name) : '',
    phone: typeof rawBody.phone === 'string' ? normalizePhoneNumber(rawBody.phone) : '',
    subject: typeof rawBody.subject === 'string' && rawBody.subject.trim() ? rawBody.subject.trim() : 'other',
    message: typeof rawBody.message === 'string' ? normalizeText(rawBody.message) : '',
    sourcePostId: rawBody.sourcePostId ?? null,
    sourceChannel: rawBody.sourceChannel ?? null,
  };

  const parsed = CreateInquiryInputSchema.safeParse(normalizedPayload);
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'لطفاً اطلاعات تماس را به درستی وارد کنید.',
    });
  }

  await enforceRateLimit(event, {
    scope: 'contact-inquiry',
    identifier: parsed.data.phone,
    maxAttempts: 4,
    windowSeconds: 900,
    errorMessage: 'درخواست‌های شما بیش از حد مجاز بوده است. لطفاً ۱۵ دقیقه دیگر مجدداً تلاش کنید.',
  });

  const db = getDb();
  let validSourcePostId: number | null = null;
  if (parsed.data.sourcePostId !== null) {
    const [foundPost] = await db
      .select({ id: schema.posts.id })
      .from(schema.posts)
      .where(eq(schema.posts.id, parsed.data.sourcePostId))
      .limit(1);
    validSourcePostId = foundPost?.id ?? null;
  }

  const [inserted] = await db
    .insert(schema.contactInquiries)
    .values({
      name: parsed.data.name,
      phone: parsed.data.phone,
      subject: parsed.data.subject,
      message: parsed.data.message,
      ipAddress: resolveClientIp(event),
      sourcePostId: validSourcePostId,
      sourceChannel: parsed.data.sourceChannel ?? null,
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
      sourceChannel: parsed.data.sourceChannel ?? 'direct',
      deviceType: detectDeviceType(getHeader(event, 'user-agent')),
    }).catch(() => undefined);
  }

  return InquiryCreatedDtoSchema.parse({
    id: inserted.id,
    message: 'درخواست شما با موفقیت ثبت شد. کارشناسان ما در کوتاه‌ترین زمان با شما تماس می‌گیرند.',
  });
});
