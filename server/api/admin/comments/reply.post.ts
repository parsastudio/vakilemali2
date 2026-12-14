import { and, eq } from 'drizzle-orm';
import { ReplyCommentInputSchema } from '~/domain/commentAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const data = await readValidatedBody(
    event,
    ReplyCommentInputSchema,
    'اطلاعات پاسخ نامعتبر است.',
  );

  const db = getDb();
  const [parent] = await db
    .select({ id: schema.comments.id })
    .from(schema.comments)
    .where(
      and(
        eq(schema.comments.id, data.parentId),
        eq(schema.comments.postId, data.postId),
      ),
    )
    .limit(1);

  if (!parent) {
    throw createError({ statusCode: 404, message: 'دیدگاه والد یافت نشد.' });
  }

  await db.insert(schema.comments).values({
    postId: data.postId,
    parentId: data.parentId,
    authorName: data.authorName,
    authorEmail: data.authorEmail,
    content: data.content,
    status: 'approved',
  });

  const postSlug = await getPostSlugById(data.postId);
  if (postSlug) {
    await invalidateForCommentMutation([{ postId: data.postId, slug: postSlug }]);
  }

  return {
    success: true,
    message: 'پاسخ شما با موفقیت ثبت و تایید شد.',
  };
});
