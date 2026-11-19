import { and, eq } from 'drizzle-orm';
import { normalizeInput, normalizeText } from '~/core/normalize';
import { ReplyCommentInputSchema } from '~/domain/commentAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    throw createError({ statusCode: 400, message: 'بدنه درخواست نامعتبر است.' });
  }

  const parsed = ReplyCommentInputSchema.safeParse({
    parentId: rawBody.parentId,
    postId: rawBody.postId,
    authorName: typeof rawBody.authorName === 'string' ? normalizeInput(rawBody.authorName) : '',
    authorEmail: typeof rawBody.authorEmail === 'string' ? normalizeInput(rawBody.authorEmail) : '',
    content: typeof rawBody.content === 'string' ? normalizeText(rawBody.content) : '',
  });

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'اطلاعات پاسخ نامعتبر است.',
    });
  }

  const db = getDb();
  const [parent] = await db
    .select({ id: schema.comments.id })
    .from(schema.comments)
    .where(
      and(
        eq(schema.comments.id, parsed.data.parentId),
        eq(schema.comments.postId, parsed.data.postId),
      ),
    )
    .limit(1);

  if (!parent) {
    throw createError({ statusCode: 404, message: 'دیدگاه والد یافت نشد.' });
  }

  await db.insert(schema.comments).values({
    postId: parsed.data.postId,
    parentId: parsed.data.parentId,
    authorName: parsed.data.authorName,
    authorEmail: parsed.data.authorEmail,
    content: parsed.data.content,
    status: 'approved',
  });

  const [postRow] = await db
    .select({ slug: schema.posts.slug })
    .from(schema.posts)
    .where(eq(schema.posts.id, parsed.data.postId))
    .limit(1);

  if (postRow) {
    await invalidateForCommentMutation([{ postId: parsed.data.postId, slug: postRow.slug }]);
  }

  return {
    success: true,
    message: 'پاسخ شما با موفقیت ثبت و تایید شد.',
  };
});
