import { eq } from 'drizzle-orm';
import { detectDeviceType, resolveCtaVariant } from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import type { CtaVariant } from '~/domain/analytics';
import { CreateInquiryInputSchema, type InquiryCreatedDto } from '~/domain/contact';

export default defineEventHandler(async (event) => {
  const data = await readValidatedBody(
    event,
    CreateInquiryInputSchema,
    'لطفاً اطلاعات تماس را به درستی وارد کنید.',
  );

  await enforceRateLimit(event, {
    scope: 'contact-inquiry-ip',
    identifier: 'global',
    maxAttempts: 10,
    windowSeconds: 900,
    errorMessage: 'تعداد درخواست‌های ارسالی از نشانی شما بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر مجدداً تلاش کنید.',
  });

  await enforceRateLimit(event, {
    scope: 'contact-inquiry',
    identifier: data.phone,
    maxAttempts: 4,
    windowSeconds: 900,
    errorMessage: 'درخواست‌های شما بیش از حد مجاز بوده است. لطفاً ۱۵ دقیقه دیگر مجدداً تلاش کنید.',
  });

  const db = getDb();
  let validSourcePostId: number | null = null;
  let sourceCtaVariant: CtaVariant | null = null;
  if (data.sourcePostId !== null) {
    const [foundPost] = await db
      .select({
        id: schema.posts.id,
        ctaMode: schema.posts.ctaMode,
        ctaOverride: schema.posts.ctaOverride,
      })
      .from(schema.posts)
      .where(eq(schema.posts.id, data.sourcePostId))
      .limit(1);
    if (foundPost) {
      validSourcePostId = foundPost.id;
      sourceCtaVariant = resolveCtaVariant(foundPost.ctaMode, foundPost.ctaOverride);
    }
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
      placement: data.placement ?? 'contact_page',
      sessionId: data.sessionId,
      status: 'new',
      leadQuality: 'unrated',
    })
    .returning({ id: schema.contactInquiries.id });

  if (!inserted) {
    throw createError({ statusCode: 500, message: 'خطا در ثبت درخواست مشاوره.' });
  }

  const session = await getAdminSession(event);
  if (!session.authenticated) {
    const effectivePlacement = data.placement ?? 'contact_page';
    void recordCtaConversion({
      eventDate: getTehranDateKey(new Date()),
      channel: 'contact_form',
      placement: effectivePlacement,
      pageKey: effectivePlacement === 'contact_page' ? 'contact' : 'post',
      postId: effectivePlacement === 'contact_page' ? null : validSourcePostId,
      attributedPostId: validSourcePostId,
      sourceChannel: data.sourceChannel ?? 'direct',
      deviceType: detectDeviceType(getHeader(event, 'user-agent')),
      sessionId: data.sessionId,
      ctaVariant: effectivePlacement === 'contact_page' ? null : sourceCtaVariant,
    }).catch((error) => {
      logServerError('analytics.contact_conversion_failed', error, {
        inquiryId: inserted.id,
        placement: effectivePlacement,
      });
    });
  }

  return {
    id: inserted.id,
    message: 'درخواست شما با موفقیت ثبت شد. کارشناسان ما در کوتاه‌ترین زمان با شما تماس می‌گیرند.',
  } satisfies InquiryCreatedDto;
});
