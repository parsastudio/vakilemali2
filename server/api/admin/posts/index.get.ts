import { and, asc, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { normalizeInput } from '~/core/normalize';
import { AdminPostListResponseDtoSchema, AdminPostsQuerySchema } from '~/domain/postAdmin';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawQuery = getQuery(event);
  const parsed = AdminPostsQuerySchema.safeParse({
    page: rawQuery.page,
    limit: rawQuery.limit,
    q: typeof rawQuery.q === 'string' ? normalizeInput(rawQuery.q) : '',
    status: rawQuery.status,
    sortBy: rawQuery.sortBy,
    order: rawQuery.order,
  });

  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'پارامترهای لیست نوشته‌ها نامعتبر است.' });
  }

  const { page, limit, q, status, sortBy, order } = parsed.data;
  const offset = (page - 1) * limit;
  const db = getDb();

  const conditions: SQL[] = [];
  if (status !== 'all') {
    conditions.push(eq(schema.posts.status, status));
  }

  const hasSearch = q.length > 0;
  const pattern = `%${q}%`;
  if (hasSearch) {
    conditions.push(or(ilike(schema.posts.title, pattern), ilike(schema.posts.content, pattern))!);
  }

  const whereExpr = conditions.length > 0 ? and(...conditions) : undefined;

  const sortCol =
    sortBy === 'title'
      ? schema.posts.title
      : sortBy === 'updated_at'
        ? schema.posts.updatedAt
        : sortBy === 'view_count'
          ? schema.posts.viewCount
          : schema.posts.createdAt;

  const sortDir = order === 'asc' ? asc(sortCol) : desc(sortCol);
  const relevanceExpr = hasSearch
    ? sql<number>`(CASE WHEN ${schema.posts.title} ILIKE ${pattern} THEN 2 ELSE 0 END) + (CASE WHEN ${schema.posts.content} ILIKE ${pattern} THEN 1 ELSE 0 END)`
    : null;

  const orderByClauses = relevanceExpr ? [desc(relevanceExpr), sortDir] : [sortDir];

  const [postRows, [countRow]] = await Promise.all([
    db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        slug: schema.posts.slug,
        status: schema.posts.status,
        viewCount: schema.posts.viewCount,
        createdAt: schema.posts.createdAt,
        updatedAt: schema.posts.updatedAt,
        thumbnail: schema.posts.thumbnail,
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

  const postIds = postRows.map((p) => p.id);
  const termsMap = new Map<number, { names: string[]; ids: number[] }>();

  if (postIds.length > 0) {
    const termRows = await db
      .select({
        postId: schema.postTerms.postId,
        termId: schema.terms.id,
        termName: schema.terms.name,
      })
      .from(schema.postTerms)
      .innerJoin(schema.terms, eq(schema.postTerms.termId, schema.terms.id))
      .where(inArray(schema.postTerms.postId, postIds));

    for (const row of termRows) {
      const existing = termsMap.get(row.postId) ?? { names: [], ids: [] };
      existing.names.push(row.termName);
      existing.ids.push(row.termId);
      termsMap.set(row.postId, existing);
    }
  }

  const total = countRow?.total ?? 0;

  return AdminPostListResponseDtoSchema.parse({
    posts: postRows.map((p) => {
      const termMeta = termsMap.get(p.id);
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        status: p.status,
        viewCount: p.viewCount,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        thumbnail: p.thumbnail ?? null,
        categoryNames: termMeta?.names ?? [],
        categoryIds: termMeta?.ids ?? [],
      };
    }),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
