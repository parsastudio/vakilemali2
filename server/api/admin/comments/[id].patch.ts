import { eq } from 'drizzle-orm';
import { normalizeInput, normalizeText } from '~/core/normalize';
import { PositiveIdSchema } from '~/domain/common';
import { EditCommentInputSchema } from '~/domain/commentAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه دیدگاه نامعتبر است.' });
  }

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    throw createError({ statusCode: 400, message: 'بدنه درخواست نامعتبر است.' });
  }

  const parsed = EditCommentInputSchema.safeParse({
    authorName: typeof rawBody.authorName === 'string' ? normalizeInput(rawBody.authorName) : '',
    authorEmail: typeof rawBody.authorEmail === 'string' ? normalizeInput(rawBody.authorEmail) : '',
    content: typeof rawBody.content === 'string' ? normalizeText(rawBody.content) : '',
  });

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'اطلاعات دیدگاه نامعتبر است.',
    });
  }

  const db = getDb();
  const [updated] = await db
    .update(schema.comments)
    .set({
      authorName: parsed.data.authorName,
      authorEmail: parsed.data.authorEmail,
      content: parsed.data.content,
    })
    .where(eq(schema.comments.id, idParsed.data))
    .returning({ id: schema.comments.id, postId: schema.comments.postId });

  if (!updated) {
    throw createError({ statusCode: 404, message: 'دیدگاه مورد نظر یافت نشد.' });
  }

  const [postRow] = await db
    .select({ slug: schema.posts.slug })
    .from(schema.posts)
    .where(eq(schema.posts.id, updated.postId))
    .limit(1);

  if (postRow) {
    await invalidateForCommentMutation([{ postId: updated.postId, slug: postRow.slug }]);
  }

  return {
    success: true,
    message: 'دیدگاه با موفقیت ویرایش شد.',
  };
});
