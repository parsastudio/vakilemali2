import { z } from 'zod';
import {
  normalizedInputSchema,
  normalizedTextSchema,
  NullablePositiveIdSchema,
  optionalEmailSchema,
} from '~/domain/common';

export const PublicCommentDtoSchema = z.object({
  id: z.number().int().positive(),
  parentId: z.number().int().positive().nullable(),
  authorName: z.string(),
  content: z.string(),
  createdAt: z.string(),
  isOfficialReply: z.boolean().optional(),
});
export type PublicCommentDto = z.infer<typeof PublicCommentDtoSchema>;

export interface CommentTreeNode extends PublicCommentDto {
  replies: CommentTreeNode[];
}

export const CreateCommentInputSchema = z.object({
  postId: z.coerce.number().int().positive('شناسه مقاله نامعتبر است.'),
  parentId: NullablePositiveIdSchema,
  authorName: normalizedInputSchema(
    z
      .string()
      .min(2, 'نام و نام خانوادگی باید حداقل ۲ کاراکتر باشد.')
      .max(120, 'طول نام نباید بیشتر از ۱۲۰ کاراکتر باشد.'),
  ),
  authorEmail: optionalEmailSchema,
  content: normalizedTextSchema(
    z
      .string()
      .min(5, 'متن دیدگاه باید حداقل ۵ کاراکتر باشد.')
      .max(2000, 'متن دیدگاه نباید بیشتر از ۲۰۰۰ کاراکتر باشد.'),
  ),
});

export const CommentListResponseDtoSchema = z.object({
  totalCount: z.number().int().nonnegative(),
  comments: z.array(PublicCommentDtoSchema),
});
export type CommentListResponseDto = z.infer<typeof CommentListResponseDtoSchema>;
