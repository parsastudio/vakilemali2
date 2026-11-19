import { desc, eq, sql } from 'drizzle-orm';
import { HomePostsDtoSchema } from '~/domain/post';
import { getDb, schema } from '../../db';
import { CACHE_KEYS, getCachedOrCompute } from '../../utils/cache';
import { toPostCardDto } from '../../utils/dto';
import { publishedMainPostWhere } from '../../utils/postFilters';

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'public, max-age=300, stale-while-revalidate=600');

  return getCachedOrCompute(CACHE_KEYS.homePosts, 300, async () => {
    const db = getDb();

    const selectFields = {
    id: schema.posts.id,
    title: schema.posts.title,
    slug: schema.posts.slug,
    thumbnail: schema.posts.thumbnail,
    categoryName: sql<string | null>`(
      SELECT t.name
      FROM terms t
      INNER JOIN post_terms pt ON pt.term_id = t.id
      WHERE pt.post_id = ${schema.posts.id}
      ORDER BY t.id ASC
      LIMIT 1
    )`,
    categorySlug: sql<string | null>`(
      SELECT t.slug
      FROM terms t
      INNER JOIN post_terms pt ON pt.term_id = t.id
      WHERE pt.post_id = ${schema.posts.id}
      ORDER BY t.id ASC
      LIMIT 1
    )`,
  };

    const [latestRows, popularRows] = await Promise.all([
      db
        .select(selectFields)
        .from(schema.posts)
        .where(publishedMainPostWhere())
        .orderBy(desc(schema.posts.createdAt))
        .limit(12),
      db
        .select(selectFields)
        .from(schema.posts)
        .where(publishedMainPostWhere())
        .orderBy(desc(schema.posts.viewCount), desc(schema.posts.createdAt))
        .limit(12),
    ]);

    return HomePostsDtoSchema.parse({
      latest: latestRows.map(toPostCardDto),
      popular: popularRows.map(toPostCardDto),
    });
  });
});
