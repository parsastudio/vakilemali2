import { and, eq } from 'drizzle-orm';
import { CreateCommentInputSchema } from '~/domain/comment';

export default defineEventHandler(async (event) => {
  const data = await readValidatedBody(
    event,
    CreateCommentInputSchema,
    'لطفاً فیلدهای دیدگاه را به درستی تکمیل کنید.',
  );

  await enforceRateLimit(event, {
    scope: 'comment-submit-ip',
    identifier: 'global',
    maxAttempts: 15,
    windowSeconds: 600,
    errorMessage: 'تعداد دیدگاه‌های ارسالی از نشانی شما بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.',
  });

  await enforceRateLimit(event, {
    scope: 'comment-submit',
    identifier: String(data.postId),
    maxAttempts: 5,
    windowSeconds: 600,
    errorMessage: 'تعداد نظرات ارسالی شما در این بازه زمانی بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.',
  });

  const db = getDb();
  const [targetPost] = await db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(and(eq(schema.posts.id, data.postId), eq(schema.posts.status, 'published')))
    .limit(1);

  if (!targetPost) {
    throw createError({ statusCode: 404, message: 'مقاله مورد نظر یافت نشد.' });
  }

  if (data.parentId !== null) {
    const [parentComment] = await db
      .select({ id: schema.comments.id })
      .from(schema.comments)
      .where(
        and(
          eq(schema.comments.id, data.parentId),
          eq(schema.comments.postId, data.postId),
        ),
      )
      .limit(1);

    if (!parentComment) {
      throw createError({ statusCode: 400, message: 'دیدگاه والد معتبر نیست.' });
    }
  }

  await db.insert(schema.comments).values({
    postId: data.postId,
    parentId: data.parentId,
    authorName: data.authorName,
    authorEmail: data.authorEmail,
    authorIp: resolveClientIp(event),
    content: data.content,
    status: 'pending',
  });

  return {
    success: true,
    message: 'نظر شما با موفقیت ثبت شد و پس از تأیید نمایش داده خواهد شد.',
  };
});
