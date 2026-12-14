import { z } from 'zod';
import { AnalyticsSourceSchema } from '~/domain/analytics';

export const ContactSubjectSchema = z.enum([
  'check',
  'family',
  'real-estate',
  'contracts',
  'criminal',
  'other',
]);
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
  name: z
    .string()
    .min(2, 'لطفاً نام و نام خانوادگی را وارد کنید.')
    .max(120, 'طول نام بیش از حد مجاز است.'),
  phone: z
    .string()
    .regex(/^09\d{9}$/, 'شماره موبایل معتبر وارد کنید (مثال: 09123456789).'),
  subject: ContactSubjectSchema.default('other'),
  message: z
    .string()
    .min(5, 'لطفاً شرح مختصری از موضوع خود بنویسید.')
    .max(3000, 'متن پیام بیش از حد طولانی است.'),
  sourcePostId: z.coerce.number().int().positive().nullable().optional().default(null),
  sourceChannel: AnalyticsSourceSchema.nullable().optional().default(null),
});
export type CreateInquiryInput = z.infer<typeof CreateInquiryInputSchema>;

export const InquiryCreatedDtoSchema = z.object({
  id: z.number().int().positive(),
  message: z.string(),
});
export type InquiryCreatedDto = z.infer<typeof InquiryCreatedDtoSchema>;
