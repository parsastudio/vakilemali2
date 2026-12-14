import { eq } from 'drizzle-orm';
import { EditCommentInputSchema } from '~/domain/commentAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const commentId = readPositiveIdParam(event, 'id', 'شناسه دیدگاه نامعتبر است.');
  const data = await readValidatedBody(
    event,
    EditCommentInputSchema,
    'اطلاعات دیدگاه نامعتبر است.',
  );

  const db = getDb();
  const [updated] = await db
    .update(schema.comments)
    .set({
      authorName: data.authorName,
      authorEmail: data.authorEmail,
      content: data.content,
    })
    .where(eq(schema.comments.id, commentId))
    .returning({ id: schema.comments.id, postId: schema.comments.postId });

  if (!updated) {
    throw createError({ statusCode: 404, message: 'دیدگاه مورد نظر یافت نشد.' });
  }

  const postSlug = await getPostSlugById(updated.postId);
  if (postSlug) {
    await invalidateForCommentMutation([{ postId: updated.postId, slug: postSlug }]);
  }

  return {
    success: true,
    message: 'دیدگاه با موفقیت ویرایش شد.',
  };
});
