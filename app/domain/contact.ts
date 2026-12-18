import { z } from 'zod';
import { normalizePhoneNumber } from '~/core/normalize';
import {
  AnalyticsSessionIdSchema,
  AnalyticsSourceSchema,
  CtaPlacementSchema,
} from '~/domain/analytics';
import { normalizedInputSchema, normalizedTextSchema } from '~/domain/common';
import { CONTACT_SUBJECT_VALUES } from '~/domain/enums';

export const ContactSubjectSchema = z.enum(CONTACT_SUBJECT_VALUES);
export type ContactSubject = z.infer<typeof ContactSubjectSchema>;

export const CONTACT_SUBJECT_LABELS: Record<ContactSubject, string> = {
  check: 'دعاوی چک و سفته',
  family: 'دعاوی خانواده (طلاق و مهریه)',
  'real-estate': 'دعاوی ملکی و ثبتی',
  contracts: 'تنظیم و فسخ قرارداد',
  criminal: 'پرونده‌های کیفری',
  other: 'سایر موارد حقوقی',
};

export const CreateInquiryInputSchema = z.object({
  name: normalizedInputSchema(
    z
      .string()
      .min(2, 'لطفاً نام و نام خانوادگی را وارد کنید.')
      .max(120, 'طول نام بیش از حد مجاز است.'),
  ),
  phone: z.preprocess(
    (val) => (typeof val === 'string' ? normalizePhoneNumber(val) : ''),
    z.string().regex(/^09\d{9}$/, 'شماره موبایل معتبر وارد کنید (مثال: 09123456789).'),
  ),
  subject: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() ? val.trim() : 'other'),
    ContactSubjectSchema,
  ),
  message: normalizedTextSchema(
    z
      .string()
      .min(5, 'لطفاً شرح مختصری از موضوع خود بنویسید.')
      .max(3000, 'متن پیام بیش از حد طولانی است.'),
  ),
  sourcePostId: z.coerce.number().int().positive().nullable().optional().default(null),
  sourceChannel: AnalyticsSourceSchema.nullable().optional().default(null),
  placement: CtaPlacementSchema.nullable().optional().default(null),
  sessionId: AnalyticsSessionIdSchema.default(null),
});

export const InquiryCreatedDtoSchema = z.object({
  id: z.number().int().positive(),
  message: z.string(),
});
export type InquiryCreatedDto = z.infer<typeof InquiryCreatedDtoSchema>;
