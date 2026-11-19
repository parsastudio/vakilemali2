import { eq, inArray } from 'drizzle-orm';
import { BulkCommentsActionSchema } from '~/domain/commentAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  const parsed = BulkCommentsActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'عملیات گروهی نامعتبر است.',
    });
  }

  const { action, commentIds } = parsed.data;
  const db = getDb();

  const affectedTargets = await db.transaction(async (tx) => {
    const targets = await tx
      .selectDistinct({
        postId: schema.comments.postId,
        slug: schema.posts.slug,
      })
      .from(schema.comments)
      .innerJoin(schema.posts, eq(schema.comments.postId, schema.posts.id))
      .where(inArray(schema.comments.id, commentIds));

    if (action === 'delete') {
      await tx.delete(schema.comments).where(inArray(schema.comments.id, commentIds));
    } else {
      await tx
        .update(schema.comments)
        .set({ status: action })
        .where(inArray(schema.comments.id, commentIds));
    }

    return targets;
  });

  await invalidateForCommentMutation(affectedTargets);

  return {
    success: true,
    message: 'عملیات روی دیدگاه‌ها با موفقیت انجام شد.',
  };
});
