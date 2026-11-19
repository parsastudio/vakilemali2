import { desc, eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';
import { TermPostItemDtoSchema } from '~/domain/termAdmin';
import { getDb, schema } from '../../../../db';
import { requireAdmin } from '../../../../utils/auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه دسته‌بندی نامعتبر است.' });
  }

  const db = getDb();
  const rows = await db
    .select({
      id: schema.posts.id,
      title: schema.posts.title,
      slug: schema.posts.slug,
    })
    .from(schema.posts)
    .innerJoin(schema.postTerms, eq(schema.posts.id, schema.postTerms.postId))
    .where(eq(schema.postTerms.termId, idParsed.data))
    .orderBy(desc(schema.posts.createdAt))
    .limit(50);

  return {
    posts: rows.map((r) => TermPostItemDtoSchema.parse(r)),
  };
});
