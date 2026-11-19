import { z } from 'zod';
import { PaginationMetaSchema, SortOrderSchema } from '~/domain/common';
import { CommentStatusSchema } from '~/domain/commentAdmin';

export const AdminPostStatusSchema = z.enum(['published', 'draft', 'archived']);
export type AdminPostStatus = z.infer<typeof AdminPostStatusSchema>;

export const AdminPostStatusFilterSchema = z.enum(['all', 'published', 'draft', 'archived']).default('all');
export type AdminPostStatusFilter = z.infer<typeof AdminPostStatusFilterSchema>;

export const AdminPostSortBySchema = z
  .enum(['created_at', 'updated_at', 'title', 'view_count'])
  .default('created_at');
export type AdminPostSortBy = z.infer<typeof AdminPostSortBySchema>;

export const AdminPostsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
  q: z.string().trim().max(120).default(''),
  status: AdminPostStatusFilterSchema,
  sortBy: AdminPostSortBySchema,
  order: SortOrderSchema,
});
export type AdminPostsQuery = z.infer<typeof AdminPostsQuerySchema>;

export const AdminPostListItemDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  status: AdminPostStatusSchema,
  viewCount: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
  thumbnail: z.string().nullable(),
  categoryNames: z.array(z.string()),
  categoryIds: z.array(z.number().int().positive()),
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
  approved: z.boolean(),
  viewCount: z.number().int().nonnegative(),
  videoLink: z.string().nullable(),
  redirectUrl: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  categoryIds: z.array(z.number().int().positive()),
  comments: z.array(AdminPostInlineCommentDtoSchema),
});
export type AdminPostDetailDto = z.infer<typeof AdminPostDetailDtoSchema>;

export const UpsertPostInputSchema = z.object({
  title: z.string().min(1, 'عنوان نوشته الزامی است.').max(400),
  slug: z.string().min(1, 'نامک (Slug) الزامی است.').max(255),
  content: z.string().min(1, 'محتوای اصلی نوشته نمی‌تواند خالی باشد.'),
  excerpt: z
    .string()
    .max(160, 'خلاصه سئو نباید بیشتر از ۱۶۰ کاراکتر باشد.')
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null)),
  thumbnail: z
    .string()
    .max(500)
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null)),
  status: AdminPostStatusSchema,
  approved: z.boolean().default(false),
  videoLink: z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null)),
  redirectUrl: z
    .string()
    .max(500)
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null)),
  categoryIds: z.array(z.number().int().positive()).default([]),
});
export type UpsertPostInput = z.infer<typeof UpsertPostInputSchema>;

export const QuickEditPostInputSchema = z.object({
  title: z.string().min(1, 'عنوان الزامی است.').max(400),
  slug: z.string().min(1, 'نامک الزامی است.').max(255),
  status: AdminPostStatusSchema,
  categoryIds: z.array(z.number().int().positive()).default([]),
});
export type QuickEditPostInput = z.infer<typeof QuickEditPostInputSchema>;

export const BulkPostActionSchema = z.object({
  action: z.enum(['published', 'draft', 'archived', 'delete']),
  postIds: z.array(z.number().int().positive()).min(1, 'حداقل یک نوشته را انتخاب کنید.').max(200),
});
export type BulkPostAction = z.infer<typeof BulkPostActionSchema>;

export const RedirectTargetDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
});
export type RedirectTargetDto = z.infer<typeof RedirectTargetDtoSchema>;
