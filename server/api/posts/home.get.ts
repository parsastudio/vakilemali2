import { desc } from 'drizzle-orm';
import { HomePostsDtoSchema } from '~/domain/post';

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'public, max-age=0, must-revalidate');

  return getTimelessCached(ISR_KEYS.homeData, async () => {
    const db = getDb();

    const [latestRows, popularRows] = await Promise.all([
      db
        .select(postCardSelectFields)
        .from(schema.posts)
        .where(publishedMainPostWhere())
        .orderBy(desc(schema.posts.createdAt))
        .limit(12),
      db
        .select(postCardSelectFields)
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
