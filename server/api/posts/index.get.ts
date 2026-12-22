import { and, desc, eq, sql, type SQL } from 'drizzle-orm';
import { type ArchivePostsDto, PostQuerySchema } from '~/domain/post';

export default defineEventHandler(async (event) => {
  const { page, limit, sort, category } = validateWithSchema(
    PostQuerySchema,
    getQuery(event),
    'پارامترهای جستجو نامعتبر است.',
  );
  setResponseHeader(event, 'Cache-Control', CACHE_CONTROL_PUBLIC_REVALIDATE);

  const computeArchive = async (): Promise<ArchivePostsDto> => {
    const offset = (page - 1) * limit;
    const db = getDb();

    let termFilterId: number | null = null;
    if (category) {
      const isNumericId = /^\d+$/.test(category);
      const [matchedTerm] = await db
        .select({ id: schema.terms.id })
        .from(schema.terms)
        .where(isNumericId ? eq(schema.terms.id, Number(category)) : eq(schema.terms.slug, category))
        .limit(1);

      if (!matchedTerm) {
        return {
          posts: [],
          pagination: { page, limit, total: 0, totalPages: 0 },
          categoryNotFound: true,
        };
      }
      termFilterId = matchedTerm.id;
    }

    const conditions: SQL[] = [publishedMainPostWhere()];
    if (termFilterId !== null) {
      conditions.push(postHasTermWhere(termFilterId));
    }
    const whereExpr = and(...conditions);

    const orderByClauses =
      sort === 'popular'
        ? [desc(schema.posts.viewCount), desc(schema.posts.createdAt)]
        : sort === 'random'
          ? [sql`RANDOM()`]
          : [desc(schema.posts.createdAt)];

    const [rows, [countRow]] = await Promise.all([
      db
        .select(postCardSelectFields)
        .from(schema.posts)
        .where(whereExpr)
        .orderBy(...orderByClauses)
        .limit(limit)
        .offset(offset),
      db
        .select({ total: sql<number>`COUNT(*)::int` })
        .from(schema.posts)
        .where(whereExpr),
    ]);

    return {
      posts: rows.map(toPostCardDto),
      pagination: buildPaginationMeta(page, limit, countRow?.total ?? 0),
    };
  };

  const canUseIsrCache = sort !== 'random' && limit === 24 && !/^\d+$/.test(category);
  if (!canUseIsrCache) {
    return computeArchive();
  }

  const archiveKey = `data:articles:${buildArticlesArchiveQueryHash({ page, limit, sort, category })}`;
  const storage = useStorage('isr');
  const cached = await storage.getItem<ArchivePostsDto>(archiveKey);
  if (cached !== null && cached !== undefined) {
    return cached;
  }

  const fresh = await computeArchive();
  const isOutOfRangePage =
    fresh.pagination.totalPages > 0 && page > fresh.pagination.totalPages;

  if (fresh.categoryNotFound || isOutOfRangePage) {
    setResponseHeader(event, 'Cache-Control', 'no-store');
    return fresh;
  }

  try {
    await storage.setItem(archiveKey, fresh as object);
  } catch (error) {
    logServerError('isr.archive_save_failed', error, { page, sort, category });
  }
  return fresh;
});
