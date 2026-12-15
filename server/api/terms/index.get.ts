import { asc } from 'drizzle-orm';

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'public, max-age=0, must-revalidate');

  return getTimelessCached(ISR_KEYS.termsData, async () => {
    const db = getDb();

    const rows = await db
      .select({
        id: schema.terms.id,
        name: schema.terms.name,
        slug: schema.terms.slug,
        parentId: schema.terms.parentId,
        ctaConfig: schema.terms.ctaConfig,
      })
      .from(schema.terms)
      .orderBy(asc(schema.terms.name));

    return {
      terms: rows.map(toTermPublicDto),
    };
  });
});
