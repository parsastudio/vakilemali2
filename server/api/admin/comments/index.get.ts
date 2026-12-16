import { and, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { AdminCommentsQuerySchema, type AdminCommentsResponseDto } from '~/domain/commentAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const { page, limit, status, q } = validateWithSchema(
    AdminCommentsQuerySchema,
    getQuery(event),
    'پارامترهای فیلتر دیدگاه‌ها نامعتبر است.',
  );
  const offset = (page - 1) * limit;
  const db = getDb();

  const conditions: SQL[] = [];
  if (status !== 'all') {
    conditions.push(eq(schema.comments.status, status));
  }
  if (q.length > 0) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(schema.comments.authorName, pattern),
        ilike(schema.comments.content, pattern),
        ilike(schema.posts.title, pattern),
      )!,
    );
  }
  const whereExpr = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, [countRow], [summaryRow]] = await Promise.all([
    db
      .select({
        id: schema.comments.id,
        postId: schema.comments.postId,
        parentId: schema.comments.parentId,
        authorName: schema.comments.authorName,
        authorEmail: schema.comments.authorEmail,
        content: schema.comments.content,
        status: schema.comments.status,
        createdAt: schema.comments.createdAt,
        postTitle: schema.posts.title,
        postSlug: schema.posts.slug,
      })
      .from(schema.comments)
      .innerJoin(schema.posts, eq(schema.comments.postId, schema.posts.id))
      .where(whereExpr)
      .orderBy(desc(schema.comments.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(schema.comments)
      .innerJoin(schema.posts, eq(schema.comments.postId, schema.posts.id))
      .where(whereExpr),
    db
      .select({
        all: sql<number>`COUNT(*)::int`,
        pending: sql<number>`COUNT(*) FILTER (WHERE ${schema.comments.status} = 'pending')::int`,
        approved: sql<number>`COUNT(*) FILTER (WHERE ${schema.comments.status} = 'approved')::int`,
        spam: sql<number>`COUNT(*) FILTER (WHERE ${schema.comments.status} = 'spam')::int`,
      })
      .from(schema.comments),
  ]);

  const parentIds = Array.from(
    new Set(rows.map((r) => r.parentId).filter((id): id is number => id !== null)),
  );
  const parentMap = new Map<number, { authorName: string; snippet: string }>();

  if (parentIds.length > 0) {
    const parentRows = await db
      .select({
        id: schema.comments.id,
        authorName: schema.comments.authorName,
        content: schema.comments.content,
      })
      .from(schema.comments)
      .where(inArray(schema.comments.id, parentIds));

    for (const p of parentRows) {
      parentMap.set(p.id, {
        authorName: p.authorName,
        snippet: p.content.length > 85 ? `${p.content.slice(0, 85)}...` : p.content,
      });
    }
  }

  const total = countRow?.total ?? 0;

  return {
    comments: rows.map((row) => {
      const parentInfo = row.parentId !== null ? parentMap.get(row.parentId) : undefined;
      return {
        id: row.id,
        postId: row.postId,
        parentId: row.parentId ?? null,
        parentAuthorName: parentInfo?.authorName ?? null,
        parentContentSnippet: parentInfo?.snippet ?? null,
        authorName: row.authorName,
        authorEmail: row.authorEmail ?? null,
        content: row.content,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        postTitle: row.postTitle,
        postSlug: row.postSlug,
      };
    }),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    summary: {
      all: summaryRow?.all ?? 0,
      pending: summaryRow?.pending ?? 0,
      approved: summaryRow?.approved ?? 0,
      spam: summaryRow?.spam ?? 0,
    },
  } satisfies AdminCommentsResponseDto;
});
