import { z } from 'zod';
import {
  normalizedInputSchema,
  normalizedTextSchema,
  optionalEmailSchema,
  PaginationMetaSchema,
} from '~/domain/common';
import { COMMENT_STATUS_VALUES } from '~/domain/enums';

export const CommentStatusSchema = z.enum(COMMENT_STATUS_VALUES);
export type CommentStatus = z.infer<typeof CommentStatusSchema>;

export const AdminCommentStatusFilterSchema = z
  .enum(['all', ...COMMENT_STATUS_VALUES] as const)
  .default('all');
export type AdminCommentStatusFilter = z.infer<typeof AdminCommentStatusFilterSchema>;

export const AdminCommentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  status: AdminCommentStatusFilterSchema,
  q: normalizedTextSchema(z.string().max(120).default('')),
});

export const AdminCommentItemDtoSchema = z.object({
  id: z.number().int().positive(),
  postId: z.number().int().positive(),
  parentId: z.number().int().positive().nullable(),
  parentAuthorName: z.string().nullable().optional(),
  parentContentSnippet: z.string().nullable().optional(),
  authorName: z.string(),
  authorEmail: z.string().nullable(),
  content: z.string(),
  status: CommentStatusSchema,
  createdAt: z.string(),
  postTitle: z.string(),
  postSlug: z.string(),
});
export type AdminCommentItemDto = z.infer<typeof AdminCommentItemDtoSchema>;

export interface AdminCommentTreeNode extends AdminCommentItemDto {
  children: AdminCommentTreeNode[];
}

export const AdminCommentsSummaryDtoSchema = z.object({
  all: z.number().int().nonnegative(),
  pending: z.number().int().nonnegative(),
  approved: z.number().int().nonnegative(),
  spam: z.number().int().nonnegative(),
});

export const AdminCommentsResponseDtoSchema = z.object({
  comments: z.array(AdminCommentItemDtoSchema),
  pagination: PaginationMetaSchema,
  summary: AdminCommentsSummaryDtoSchema.optional(),
});
export type AdminCommentsResponseDto = z.infer<typeof AdminCommentsResponseDtoSchema>;

export const UpdateCommentStatusInputSchema = z.object({
  status: CommentStatusSchema,
});

export const EditCommentInputSchema = z.object({
  authorName: normalizedInputSchema(z.string().min(1, 'نام نویسنده الزامی است.').max(255)),
  authorEmail: optionalEmailSchema,
  content: normalizedTextSchema(z.string().min(1, 'متن دیدگاه الزامی است.').max(3000)),
});
export type EditCommentInput = z.infer<typeof EditCommentInputSchema>;

export const ReplyCommentInputSchema = z.object({
  parentId: z.coerce.number().int().positive(),
  postId: z.coerce.number().int().positive(),
  authorName: normalizedInputSchema(z.string().min(1, 'نام پاسخ‌دهنده الزامی است.').max(255)),
  authorEmail: optionalEmailSchema,
  content: normalizedTextSchema(z.string().min(1, 'متن پاسخ الزامی است.').max(3000)),
});
export type ReplyCommentInput = z.infer<typeof ReplyCommentInputSchema>;

export const BulkCommentsActionSchema = z.object({
  action: z.enum([...COMMENT_STATUS_VALUES, 'delete'] as const),
  commentIds: z.array(z.number().int().positive()).min(1, 'حداقل یک دیدگاه را انتخاب کنید.').max(200),
});
