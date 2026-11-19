import { and, desc, eq, sql, type SQL } from 'drizzle-orm';
import { normalizeInput } from '~/core/normalize';
import { ArchivePostsDtoSchema, PostQuerySchema } from '~/domain/post';

export default defineEventHandler(async (event) => {
  const rawQuery = getQuery(event);
  const parsed = PostQuerySchema.safeParse({
    page: rawQuery.page,
    limit: rawQuery.limit,
    sort: rawQuery.sort,
    category: typeof rawQuery.category === 'string' ? normalizeInput(rawQuery.category) : '',
  });

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'پارامترهای جستجو نامعتبر است.',
    });
  }

  const { page, limit, sort, category } = parsed.data;
  setResponseHeader(event, 'Cache-Control', 'public, max-age=0, must-revalidate');

  const computeArchive = async () => {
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
      return ArchivePostsDtoSchema.parse({
        posts: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      });
    }
    termFilterId = matchedTerm.id;
  }

  const conditions: SQL[] = [publishedMainPostWhere()];
  if (termFilterId !== null) {
    conditions.push(
      sql`EXISTS (SELECT 1 FROM post_terms pt WHERE pt.post_id = ${schema.posts.id} AND pt.term_id = ${termFilterId})`,
    );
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
      .select({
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
      })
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

  const total = countRow?.total ?? 0;
  const totalPages = Math.ceil(total / limit);

    return ArchivePostsDtoSchema.parse({
      posts: rows.map(toPostCardDto),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  };

  if (sort === 'random') {
    return computeArchive();
  }

  const archiveKey = `data:articles:${buildArticlesArchiveQueryHash({ page, limit, sort, category })}`;
  return getTimelessCached(archiveKey, computeArchive);
});
