import { z } from 'zod';

export const CommentStatusSchema = z.enum(['pending', 'approved', 'spam']);
export type CommentStatus = z.infer<typeof CommentStatusSchema>;

export const UpdateCommentStatusInputSchema = z.object({
  status: CommentStatusSchema,
});
export type UpdateCommentStatusInput = z.infer<typeof UpdateCommentStatusInputSchema>;
