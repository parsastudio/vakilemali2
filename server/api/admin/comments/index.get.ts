import { desc, eq, sql } from 'drizzle-orm';
import { AdminCommentsQuerySchema, AdminCommentsResponseDtoSchema } from '~/domain/commentAdmin';
import { getDb, schema } from '../../../db';
import { requireAdmin } from '../../../utils/auth';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const rawQuery = getQuery(event);
  const parsed = AdminCommentsQuerySchema.safeParse({
    page: rawQuery.page,
    limit: rawQuery.limit,
    status: rawQuery.status,
  });

  if (!parsed.success) {
    throw createError({ statusCode: 400, message: 'پارامترهای فیلتر دیدگاه‌ها نامعتبر است.' });
  }

  const { page, limit, status } = parsed.data;
  const offset = (page - 1) * limit;
  const db = getDb();

  const whereExpr = status !== 'all' ? eq(schema.comments.status, status) : undefined;

  const [rows, [countRow]] = await Promise.all([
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
      .where(whereExpr),
  ]);

  const total = countRow?.total ?? 0;

  return AdminCommentsResponseDtoSchema.parse({
    comments: rows.map((row) => ({
      id: row.id,
      postId: row.postId,
      parentId: row.parentId ?? null,
      authorName: row.authorName,
      authorEmail: row.authorEmail ?? null,
      content: row.content,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      postTitle: row.postTitle,
      postSlug: row.postSlug,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});
