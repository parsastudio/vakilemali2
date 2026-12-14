import { eq } from 'drizzle-orm';
import { UpdateCommentStatusInputSchema } from '~/domain/commentAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const commentId = readPositiveIdParam(event, 'id', 'شناسه دیدگاه نامعتبر است.');
  const { status } = await readValidatedBody(
    event,
    UpdateCommentStatusInputSchema,
    'وضعیت دیدگاه نامعتبر است.',
  );

  const db = getDb();
  const [updated] = await db
    .update(schema.comments)
    .set({ status })
    .where(eq(schema.comments.id, commentId))
    .returning({ id: schema.comments.id, postId: schema.comments.postId });

  if (!updated) {
    throw createError({ statusCode: 404, message: 'دیدگاه یافت نشد.' });
  }

  const postSlug = await getPostSlugById(updated.postId);
  if (postSlug) {
    await invalidateForCommentMutation([{ postId: updated.postId, slug: postSlug }]);
  }

  return {
    success: true,
    message: 'وضعیت دیدگاه به‌روزرسانی شد.',
  };
});
