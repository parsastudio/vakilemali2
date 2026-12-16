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
  const { parentApproved } = await db.transaction(async (tx) => {
    const [parent] = await tx
      .select({ id: schema.comments.id, status: schema.comments.status })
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

    let approvedParent = false;
    if (parent.status === 'pending') {
      await tx
        .update(schema.comments)
        .set({ status: 'approved' })
        .where(eq(schema.comments.id, parent.id));
      approvedParent = true;
    }

    await tx.insert(schema.comments).values({
      postId: data.postId,
      parentId: data.parentId,
      authorName: data.authorName,
      authorEmail: data.authorEmail,
      content: data.content,
      status: 'approved',
    });

    return { parentApproved: approvedParent };
  });

  const postSlug = await getPostSlugById(data.postId);
  if (postSlug) {
    await invalidateForCommentMutation([{ postId: data.postId, slug: postSlug }]);
  }

  return {
    success: true,
    message: parentApproved
      ? 'پاسخ شما با موفقیت ثبت و به همراه دیدگاه والد تایید شد.'
      : 'پاسخ شما با موفقیت ثبت و تایید شد.',
  };
});
