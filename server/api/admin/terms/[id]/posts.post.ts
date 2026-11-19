import { PositiveIdSchema } from '~/domain/common';
import { TermPostLinkInputSchema } from '~/domain/termAdmin';
import { getDb, schema } from '../../../../db';
import { requireAdmin } from '../../../../utils/auth';
import { invalidatePublicContentCaches } from '../../../../utils/cache';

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

  await invalidatePublicContentCaches();

  return { success: true };
});
