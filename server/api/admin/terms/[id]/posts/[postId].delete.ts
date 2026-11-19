import { and, eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const termIdParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  const postIdParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'postId'));
  if (!termIdParsed.success || !postIdParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه‌های ارسالی نامعتبر است.' });
  }

  const db = getDb();
  await db
    .delete(schema.postTerms)
    .where(
      and(
        eq(schema.postTerms.termId, termIdParsed.data),
        eq(schema.postTerms.postId, postIdParsed.data),
      ),
    );

  const [postRow] = await db
    .select({ slug: schema.posts.slug })
    .from(schema.posts)
    .where(eq(schema.posts.id, postIdParsed.data))
    .limit(1);

  await invalidateForPostMutation({
    oldSlug: postRow?.slug,
    categoryIds: [termIdParsed.data],
  });

  return { success: true };
});
