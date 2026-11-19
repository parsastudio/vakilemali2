import { and, eq } from 'drizzle-orm';
import { normalizeInput, normalizeText } from '~/core/normalize';
import { CreateCommentInputSchema } from '~/domain/comment';
import { getDb, schema } from '../../db';
import { enforceRateLimit, resolveClientIp } from '../../utils/rateLimit';

export default defineEventHandler(async (event) => {
  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    throw createError({ statusCode: 400, message: 'اطلاعات ارسالی نامعتبر است.' });
  }

  const normalizedPayload = {
    postId: rawBody.postId,
    parentId: rawBody.parentId ? rawBody.parentId : null,
    authorName: typeof rawBody.authorName === 'string' ? normalizeInput(rawBody.authorName) : '',
    authorEmail: typeof rawBody.authorEmail === 'string' ? normalizeInput(rawBody.authorEmail) : '',
    content: typeof rawBody.content === 'string' ? normalizeText(rawBody.content) : '',
  };

  const parsed = CreateCommentInputSchema.safeParse(normalizedPayload);
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'لطفاً فیلدهای دیدگاه را به درستی تکمیل کنید.',
    });
  }

  await enforceRateLimit(event, {
    scope: 'comment-submit',
    identifier: String(parsed.data.postId),
    maxAttempts: 5,
    windowSeconds: 600,
    errorMessage: 'تعداد نظرات ارسالی شما در این بازه زمانی بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.',
  });

  const db = getDb();
  const [targetPost] = await db
    .select({ id: schema.posts.id })
    .from(schema.posts)
    .where(and(eq(schema.posts.id, parsed.data.postId), eq(schema.posts.status, 'published')))
    .limit(1);

  if (!targetPost) {
    throw createError({ statusCode: 404, message: 'مقاله مورد نظر یافت نشد.' });
  }

  if (parsed.data.parentId !== null) {
    const [parentComment] = await db
      .select({ id: schema.comments.id })
      .from(schema.comments)
      .where(
        and(
          eq(schema.comments.id, parsed.data.parentId),
          eq(schema.comments.postId, parsed.data.postId),
        ),
      )
      .limit(1);

    if (!parentComment) {
      throw createError({ statusCode: 400, message: 'دیدگاه والد معتبر نیست.' });
    }
  }

  await db.insert(schema.comments).values({
    postId: parsed.data.postId,
    parentId: parsed.data.parentId,
    authorName: parsed.data.authorName,
    authorEmail: parsed.data.authorEmail,
    authorIp: resolveClientIp(event),
    content: parsed.data.content,
    status: 'pending',
  });

  return {
    success: true,
    message: 'نظر شما با موفقیت ثبت شد و پس از تأیید نمایش داده خواهد شد.',
  };
});
