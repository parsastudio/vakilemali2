import { and, eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';
import { getDb, schema } from '../../../../../db';
import { requireAdmin } from '../../../../../utils/auth';
import { invalidatePublicContentCaches } from '../../../../../utils/cache';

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

  await invalidatePublicContentCaches();

  return { success: true };
});
