import { eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';
import { UpdateCommentStatusInputSchema } from '~/domain/commentAdmin';
import { getDb, schema } from '../../../../db';
import { requireAdmin } from '../../../../utils/auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه دیدگاه نامعتبر است.' });
  }

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  const parsed = UpdateCommentStatusInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'وضعیت دیدگاه نامعتبر است.' });
  }

  const db = getDb();
  const [updated] = await db
    .update(schema.comments)
    .set({ status: parsed.data.status })
    .where(eq(schema.comments.id, idParsed.data))
    .returning({ id: schema.comments.id });

  if (!updated) {
    throw createError({ statusCode: 404, message: 'دیدگاه یافت نشد.' });
  }

  return {
    success: true,
    message: 'وضعیت دیدگاه به‌روزرسانی شد.',
  };
});
