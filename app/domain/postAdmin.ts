import { z } from 'zod';
import {
  isReservedPostSlug,
  isSafeRedirectUrl,
  isSelfRedirectTarget,
  isValidSingleSegmentSlug,
} from '~/core/routeUtils';
import {
  normalizedInputSchema,
  normalizedTextSchema,
  NullablePositiveIdSchema,
  optionalTrimmedSchema,
  PaginationMetaSchema,
} from '~/domain/common';
import { CommentStatusSchema } from '~/domain/commentAdmin';
import { CtaConfigSchema, CtaModeSchema, NullableCtaConfigSchema } from '~/domain/cta';
import { POST_STATUS_VALUES } from '~/domain/enums';

export const AdminPostStatusSchema = z.enum(POST_STATUS_VALUES);
export type AdminPostStatus = z.infer<typeof AdminPostStatusSchema>;

export const AdminPostStatusFilterSchema = z
  .enum(['all', ...POST_STATUS_VALUES] as const)
  .default('all');
export type AdminPostStatusFilter = z.infer<typeof AdminPostStatusFilterSchema>;

export const AdminPostSortSchema = z
  .enum(['newest', 'views_desc', 'views_asc', 'updated'])
  .default('newest');
export type AdminPostSort = z.infer<typeof AdminPostSortSchema>;

export const AdminPostsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
  q: normalizedInputSchema(z.string().max(120).default('')),
  status: AdminPostStatusFilterSchema,
  categoryId: NullablePositiveIdSchema,
  sort: AdminPostSortSchema,
});

export const AdminPostListItemDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  status: AdminPostStatusSchema,
  viewCount: z.number().int().nonnegative(),
  createdAt: z.string(),
  categoryNames: z.array(z.string()),
  categoryIds: z.array(z.number().int().positive()),
  ctaMode: CtaModeSchema.optional(),
  hasCustomCta: z.boolean().optional(),
  hasRedirect: z.boolean().optional(),
});
export type AdminPostListItemDto = z.infer<typeof AdminPostListItemDtoSchema>;

export const AdminPostListResponseDtoSchema = z.object({
  posts: z.array(AdminPostListItemDtoSchema),
  pagination: PaginationMetaSchema,
});
export type AdminPostListResponseDto = z.infer<typeof AdminPostListResponseDtoSchema>;

export const AdminPostInlineCommentDtoSchema = z.object({
  id: z.number().int().positive(),
  authorName: z.string(),
  content: z.string(),
  createdAt: z.string(),
  status: CommentStatusSchema,
});
export type AdminPostInlineCommentDto = z.infer<typeof AdminPostInlineCommentDtoSchema>;

export const AdminPostDetailDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  content: z.string(),
  excerpt: z.string().nullable(),
  thumbnail: z.string().nullable(),
  status: AdminPostStatusSchema,
  viewCount: z.number().int().nonnegative(),
  videoLink: z.string().nullable(),
  redirectUrl: z.string().nullable(),
  ctaMode: CtaModeSchema,
  ctaOverride: CtaConfigSchema.nullable(),
  updatedAt: z.string(),
  categoryIds: z.array(z.number().int().positive()),
  comments: z.array(AdminPostInlineCommentDtoSchema),
});
export type AdminPostDetailDto = z.infer<typeof AdminPostDetailDtoSchema>;

const postSlugFieldSchema = normalizedInputSchema(
  z
    .string()
    .min(1, 'نامک (Slug) الزامی است.')
    .max(255)
    .refine(isValidSingleSegmentSlug, 'نامک نباید شامل فاصله، اسلش (/) یا کاراکترهای غیرمجاز باشد.')
    .refine((val) => !isReservedPostSlug(val), 'این نامک با مسیرهای اصلی سایت تداخل دارد و قابل استفاده نیست.'),
);

export const UpsertPostInputSchema = z
  .object({
    title: normalizedTextSchema(z.string().min(1, 'عنوان نوشته الزامی است.').max(400)),
    slug: postSlugFieldSchema,
    content: z.string().min(1, 'محتوای اصلی نوشته نمی‌تواند خالی باشد.'),
    excerpt: optionalTrimmedSchema(160, 'خلاصه سئو نباید بیشتر از ۱۶۰ کاراکتر باشد.', true),
    thumbnail: optionalTrimmedSchema(500),
    status: AdminPostStatusSchema,
    videoLink: optionalTrimmedSchema(),
    redirectUrl: optionalTrimmedSchema(500).refine(
      (val) => val === null || isSafeRedirectUrl(val),
      'نشانی ریدارکت نامعتبر یا غیرایمن است.',
    ),
    categoryIds: z.array(z.coerce.number().int().positive()).default([]),
    ctaMode: CtaModeSchema,
    ctaOverride: NullableCtaConfigSchema.default(null),
  })
  .refine((data) => !isSelfRedirectTarget(data.slug, data.redirectUrl), {
    message: 'نشانی ریدارکت نمی‌تواند به خود همین نوشته اشاره کند.',
    path: ['redirectUrl'],
  });
export type UpsertPostInput = z.infer<typeof UpsertPostInputSchema>;

export const QuickEditPostInputSchema = z.object({
  title: normalizedTextSchema(z.string().min(1, 'عنوان الزامی است.').max(400)),
  slug: postSlugFieldSchema,
  status: AdminPostStatusSchema,
  categoryIds: z.array(z.coerce.number().int().positive()).default([]),
});
export type QuickEditPostInput = z.infer<typeof QuickEditPostInputSchema>;

export const BulkPostActionSchema = z.object({
  action: z.enum([...POST_STATUS_VALUES, 'delete'] as const),
  postIds: z.array(z.number().int().positive()).min(1, 'حداقل یک نوشته را انتخاب کنید.').max(200),
});
