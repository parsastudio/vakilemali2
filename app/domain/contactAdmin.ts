import { z } from 'zod';
import { AnalyticsSourceSchema } from '~/domain/analytics';
import { PaginationMetaSchema } from '~/domain/common';

export const InquiryStatusSchema = z.enum(['new', 'reviewed', 'archived']);
export type InquiryStatus = z.infer<typeof InquiryStatusSchema>;

export const InquiryStatusFilterSchema = z.enum(['all', 'new', 'reviewed', 'archived']).default('all');
export type InquiryStatusFilter = z.infer<typeof InquiryStatusFilterSchema>;

export const AdminInquiriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: InquiryStatusFilterSchema,
});
export type AdminInquiriesQuery = z.infer<typeof AdminInquiriesQuerySchema>;

export const AdminInquiryDtoSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  phone: z.string(),
  subject: z.string(),
  message: z.string(),
  status: InquiryStatusSchema,
  sourcePostId: z.number().int().positive().nullable(),
  sourcePostTitle: z.string().nullable(),
  sourcePostSlug: z.string().nullable(),
  sourceChannel: AnalyticsSourceSchema.nullable(),
  createdAt: z.string(),
});
export type AdminInquiryDto = z.infer<typeof AdminInquiryDtoSchema>;

export const AdminInquiriesResponseDtoSchema = z.object({
  inquiries: z.array(AdminInquiryDtoSchema),
  pagination: PaginationMetaSchema,
});
export type AdminInquiriesResponseDto = z.infer<typeof AdminInquiriesResponseDtoSchema>;

export const UpdateInquiryStatusInputSchema = z.object({
  status: InquiryStatusSchema,
});
export type UpdateInquiryStatusInput = z.infer<typeof UpdateInquiryStatusInputSchema>;
