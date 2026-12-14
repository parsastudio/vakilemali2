import { inArray } from 'drizzle-orm';
import { BulkPostActionSchema } from '~/domain/postAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  const parsed = BulkPostActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'عملیات گروهی نامعتبر است.',
    });
  }

  const { action, postIds } = parsed.data;
  const db = getDb();

  const affected = await db.transaction(async (tx) => {
    const postRows = await tx
      .select({ slug: schema.posts.slug })
      .from(schema.posts)
      .where(inArray(schema.posts.id, postIds));

    const termRows = await tx
      .select({ termId: schema.postTerms.termId })
      .from(schema.postTerms)
      .where(inArray(schema.postTerms.postId, postIds));

    if (action === 'delete') {
      await tx.delete(schema.posts).where(inArray(schema.posts.id, postIds));
    } else {
      await tx
        .update(schema.posts)
        .set({
          status: action,
        })
        .where(inArray(schema.posts.id, postIds));
    }

    return {
      slugs: postRows.map((r) => r.slug),
      categoryIds: termRows.map((t) => t.termId),
    };
  });

  await invalidateForPostsBulk(affected.slugs, affected.categoryIds, postIds);

  return {
    success: true,
    message: 'عملیات گروهی با موفقیت انجام شد.',
  };
});
