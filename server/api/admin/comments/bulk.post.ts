import { inArray } from 'drizzle-orm';
import { BulkCommentsActionSchema } from '~/domain/commentAdmin';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';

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

  await db.transaction(async (tx) => {
    if (action === 'delete') {
      await tx.delete(schema.comments).where(inArray(schema.comments.id, commentIds));
    } else {
      await tx
        .update(schema.comments)
        .set({ status: action })
        .where(inArray(schema.comments.id, commentIds));
    }
  });

  return {
    success: true,
    message: 'عملیات روی دیدگاه‌ها با موفقیت انجام شد.',
  };
});
