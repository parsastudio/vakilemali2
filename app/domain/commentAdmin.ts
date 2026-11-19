import { z } from 'zod';
import { PaginationMetaSchema } from '~/domain/common';

export const CommentStatusSchema = z.enum(['pending', 'approved', 'spam']);
export type CommentStatus = z.infer<typeof CommentStatusSchema>;

export const AdminCommentStatusFilterSchema = z
  .enum(['all', 'pending', 'approved', 'spam'])
  .default('all');
export type AdminCommentStatusFilter = z.infer<typeof AdminCommentStatusFilterSchema>;

export const AdminCommentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  status: AdminCommentStatusFilterSchema,
});
export type AdminCommentsQuery = z.infer<typeof AdminCommentsQuerySchema>;

export const AdminCommentItemDtoSchema = z.object({
  id: z.number().int().positive(),
  postId: z.number().int().positive(),
  parentId: z.number().int().positive().nullable(),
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

export const AdminCommentsResponseDtoSchema = z.object({
  comments: z.array(AdminCommentItemDtoSchema),
  pagination: PaginationMetaSchema,
});
export type AdminCommentsResponseDto = z.infer<typeof AdminCommentsResponseDtoSchema>;

export const UpdateCommentStatusInputSchema = z.object({
  status: CommentStatusSchema,
});
export type UpdateCommentStatusInput = z.infer<typeof UpdateCommentStatusInputSchema>;

export const EditCommentInputSchema = z.object({
  authorName: z.string().min(1, 'نام نویسنده الزامی است.').max(255),
  authorEmail: z
    .string()
    .email('فرمت ایمیل نامعتبر است.')
    .max(255)
    .nullable()
    .or(z.literal(''))
    .transform((v) => (v ? v : null)),
  content: z.string().min(1, 'متن دیدگاه الزامی است.').max(3000),
});
export type EditCommentInput = z.infer<typeof EditCommentInputSchema>;

export const ReplyCommentInputSchema = z.object({
  parentId: z.coerce.number().int().positive(),
  postId: z.coerce.number().int().positive(),
  authorName: z.string().min(1, 'نام پاسخ‌دهنده الزامی است.').max(255),
  authorEmail: z
    .string()
    .email('فرمت ایمیل نامعتبر است.')
    .max(255)
    .nullable()
    .or(z.literal(''))
    .transform((v) => (v ? v : null)),
  content: z.string().min(1, 'متن پاسخ الزامی است.').max(3000),
});
export type ReplyCommentInput = z.infer<typeof ReplyCommentInputSchema>;

export const BulkCommentsActionSchema = z.object({
  action: z.enum(['approved', 'pending', 'spam', 'delete']),
  commentIds: z.array(z.number().int().positive()).min(1, 'حداقل یک دیدگاه را انتخاب کنید.').max(200),
});
export type BulkCommentsAction = z.infer<typeof BulkCommentsActionSchema>;
