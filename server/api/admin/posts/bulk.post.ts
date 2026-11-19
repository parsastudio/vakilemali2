import { inArray } from 'drizzle-orm';
import { BulkPostActionSchema } from '~/domain/postAdmin';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';
import { invalidatePublicContentCaches } from '../../../utils/cache';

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

  await db.transaction(async (tx) => {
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
  });

  await invalidatePublicContentCaches();

  return {
    success: true,
    message: 'عملیات گروهی با موفقیت انجام شد.',
  };
});
