import { asc } from 'drizzle-orm';
import { buildTermTree } from '~/core/treeBuilder';
import { getDb, schema } from '../../db';
import { CACHE_KEYS, getCachedOrCompute } from '../../utils/cache';
import { toTermPublicDto } from '../../utils/dto';

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'public, max-age=600, stale-while-revalidate=1200');

  return getCachedOrCompute(CACHE_KEYS.publicTerms, 600, async () => {
    const db = getDb();

    const rows = await db
      .select({
        id: schema.terms.id,
        name: schema.terms.name,
        slug: schema.terms.slug,
        parentId: schema.terms.parentId,
      })
      .from(schema.terms)
      .orderBy(asc(schema.terms.name));

    const terms = rows.map(toTermPublicDto);
    return {
      terms,
      tree: buildTermTree(terms),
    };
  });
});
