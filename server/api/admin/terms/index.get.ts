import { desc, eq, ilike, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { normalizeText } from '~/core/normalize';
import { AdminTermItemDtoSchema } from '~/domain/termAdmin';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawQ = getQuery(event).q;
  const q = typeof rawQ === 'string' ? normalizeText(rawQ) : '';
  const db = getDb();
  const parentTerms = alias(schema.terms, 'parent_terms');

  const whereExpr = q
    ? or(ilike(schema.terms.name, `%${q}%`), ilike(schema.terms.slug, `%${q}%`))
    : undefined;

  const rows = await db
    .select({
      id: schema.terms.id,
      name: schema.terms.name,
      slug: schema.terms.slug,
      parentId: schema.terms.parentId,
      parentName: parentTerms.name,
      postCount: sql<number>`COUNT(${schema.postTerms.postId})::int`,
    })
    .from(schema.terms)
    .leftJoin(parentTerms, eq(schema.terms.parentId, parentTerms.id))
    .leftJoin(schema.postTerms, eq(schema.terms.id, schema.postTerms.termId))
    .where(whereExpr)
    .groupBy(schema.terms.id, parentTerms.name)
    .orderBy(desc(schema.terms.id));

  return {
    terms: rows.map((row) =>
      AdminTermItemDtoSchema.parse({
        id: row.id,
        name: row.name,
        slug: row.slug,
        parentId: row.parentId ?? null,
        parentName: row.parentName ?? null,
        postCount: row.postCount,
      }),
    ),
  };
});
