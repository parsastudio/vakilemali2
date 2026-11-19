import { eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';
import { TermPostLinkInputSchema } from '~/domain/termAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const termIdParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!termIdParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه دسته‌بندی نامعتبر است.' });
  }

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  const bodyParsed = TermPostLinkInputSchema.safeParse(rawBody);
  if (!bodyParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه نوشته نامعتبر است.' });
  }

  const db = getDb();
  await db
    .insert(schema.postTerms)
    .values({
      termId: termIdParsed.data,
      postId: bodyParsed.data.postId,
    })
    .onConflictDoNothing();

  const [postRow] = await db
    .select({ slug: schema.posts.slug })
    .from(schema.posts)
    .where(eq(schema.posts.id, bodyParsed.data.postId))
    .limit(1);

  await invalidateForPostMutation({
    newSlug: postRow?.slug,
    categoryIds: [termIdParsed.data],
  });

  return { success: true };
});
