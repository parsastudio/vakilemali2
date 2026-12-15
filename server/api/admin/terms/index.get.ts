import { desc, eq, ilike, or, sql } from 'drizzle-orm';
import { normalizeText } from '~/core/normalize';
import type { AdminTermItemDto } from '~/domain/termAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawQ = getQuery(event).q;
  const q = typeof rawQ === 'string' ? normalizeText(rawQ) : '';
  const db = getDb();

  const whereExpr = q
    ? or(ilike(schema.terms.name, `%${q}%`), ilike(schema.terms.slug, `%${q}%`))
    : undefined;

  const rows = await db
    .select({
      id: schema.terms.id,
      name: schema.terms.name,
      slug: schema.terms.slug,
      parentId: schema.terms.parentId,
      ctaConfig: schema.terms.ctaConfig,
      postCount: sql<number>`COUNT(${schema.postTerms.postId})::int`,
    })
    .from(schema.terms)
    .leftJoin(schema.postTerms, eq(schema.terms.id, schema.postTerms.termId))
    .where(whereExpr)
    .groupBy(schema.terms.id)
    .orderBy(desc(schema.terms.id));

  return {
    terms: rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      parentId: row.parentId ?? null,
      postCount: row.postCount,
      ctaConfig: row.ctaConfig ?? null,
    })) satisfies AdminTermItemDto[],
  };
});
