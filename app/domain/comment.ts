import { z } from 'zod';

export const PublicCommentDtoSchema = z.object({
  id: z.number().int().positive(),
  parentId: z.number().int().positive().nullable(),
  authorName: z.string(),
  content: z.string(),
  createdAt: z.string(),
});
export type PublicCommentDto = z.infer<typeof PublicCommentDtoSchema>;

export interface CommentTreeNode extends PublicCommentDto {
  replies: CommentTreeNode[];
}

export const CreateCommentInputSchema = z.object({
  postId: z.coerce.number().int().positive('شناسه مقاله نامعتبر است.'),
  parentId: z.coerce.number().int().positive().nullable().default(null),
  authorName: z
    .string()
    .min(2, 'نام و نام خانوادگی باید حداقل ۲ کاراکتر باشد.')
    .max(120, 'طول نام نباید بیشتر از ۱۲۰ کاراکتر باشد.'),
  authorEmail: z
    .string()
    .email('فرمت ایمیل نامعتبر است.')
    .max(255)
    .nullable()
    .or(z.literal(''))
    .transform((val) => (val ? val : null)),
  content: z
    .string()
    .min(5, 'متن دیدگاه باید حداقل ۵ کاراکتر باشد.')
    .max(2000, 'متن دیدگاه نباید بیشتر از ۲۰۰۰ کاراکتر باشد.'),
});
export type CreateCommentInput = z.infer<typeof CreateCommentInputSchema>;

export const CommentListResponseDtoSchema = z.object({
  totalCount: z.number().int().nonnegative(),
  comments: z.array(PublicCommentDtoSchema),
});
export type CommentListResponseDto = z.infer<typeof CommentListResponseDtoSchema>;
