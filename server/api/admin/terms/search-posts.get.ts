import { and, desc, ilike, sql } from 'drizzle-orm';
import { normalizeText } from '~/core/normalize';
import { PositiveIdSchema } from '~/domain/common';
import { TermPostItemDtoSchema } from '~/domain/termAdmin';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawQuery = getQuery(event);
  const termIdParsed = PositiveIdSchema.safeParse(rawQuery.termId);
  const q = typeof rawQuery.q === 'string' ? normalizeText(rawQuery.q) : '';

  if (!termIdParsed.success || q.length < 2) {
    return { posts: [] };
  }

  const db = getDb();
  const rows = await db
    .select({
      id: schema.posts.id,
      title: schema.posts.title,
      slug: schema.posts.slug,
    })
    .from(schema.posts)
    .where(
      and(
        ilike(schema.posts.title, `%${q}%`),
        sql`NOT EXISTS (
          SELECT 1 FROM post_terms pt
          WHERE pt.post_id = ${schema.posts.id} AND pt.term_id = ${termIdParsed.data}
        )`,
      ),
    )
    .orderBy(desc(schema.posts.createdAt))
    .limit(10);

  return {
    posts: rows.map((r) => TermPostItemDtoSchema.parse(r)),
  };
});
