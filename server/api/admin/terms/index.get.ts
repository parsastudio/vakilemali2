import { desc, eq, sql } from 'drizzle-orm';
import type { AdminTermItemDto } from '~/domain/termAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const db = getDb();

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
