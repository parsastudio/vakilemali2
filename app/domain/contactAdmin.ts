import { z } from 'zod';
import { AnalyticsSourceSchema, CtaPlacementSchema } from '~/domain/analytics';
import {
  normalizedInputSchema,
  optionalTrimmedSchema,
  PaginationMetaSchema,
} from '~/domain/common';

export const InquiryStatusSchema = z.enum(['new', 'reviewed', 'archived']);
export type InquiryStatus = z.infer<typeof InquiryStatusSchema>;

export const InquiryStatusFilterSchema = z.enum(['all', 'new', 'reviewed', 'archived']).default('all');
export type InquiryStatusFilter = z.infer<typeof InquiryStatusFilterSchema>;

export const LeadQualitySchema = z.enum(['unrated', 'qualified', 'converted', 'low_quality']);
export type LeadQuality = z.infer<typeof LeadQualitySchema>;

export const LeadQualityFilterSchema = z
  .enum(['all', 'unrated', 'qualified', 'converted', 'low_quality'])
  .default('all');
export type LeadQualityFilter = z.infer<typeof LeadQualityFilterSchema>;

export const InquirySubjectFilterSchema = z
  .enum(['all', 'check', 'family', 'real-estate', 'contracts', 'criminal', 'other'])
  .default('all');
export type InquirySubjectFilter = z.infer<typeof InquirySubjectFilterSchema>;

export const AdminInquiriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: InquiryStatusFilterSchema,
  quality: LeadQualityFilterSchema,
  subject: InquirySubjectFilterSchema,
  q: normalizedInputSchema(z.string().max(120).default('')),
});

export const AdminInquiryDtoSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  phone: z.string(),
  subject: z.string(),
  message: z.string(),
  status: InquiryStatusSchema,
  leadQuality: LeadQualitySchema,
  adminNote: z.string().nullable().default(null),
  placement: CtaPlacementSchema.nullable(),
  sourcePostId: z.number().int().positive().nullable(),
  sourcePostTitle: z.string().nullable(),
  sourcePostSlug: z.string().nullable(),
  sourceChannel: AnalyticsSourceSchema.nullable(),
  createdAt: z.string(),
});

export const AdminInquiriesResponseDtoSchema = z.object({
  inquiries: z.array(AdminInquiryDtoSchema),
  pagination: PaginationMetaSchema,
});
export type AdminInquiriesResponseDto = z.infer<typeof AdminInquiriesResponseDtoSchema>;

export const UpdateInquiryStatusInputSchema = z.object({
  status: InquiryStatusSchema,
});

export const UpdateInquiryQualityInputSchema = z.object({
  leadQuality: LeadQualitySchema,
});

export const UpdateInquiryNoteInputSchema = z.object({
  adminNote: optionalTrimmedSchema(2000, 'یادداشت نباید بیشتر از ۲۰۰۰ کاراکتر باشد.', true),
});
