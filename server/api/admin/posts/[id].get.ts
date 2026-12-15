import { desc, eq } from 'drizzle-orm';
import type { AdminPostDetailDto } from '~/domain/postAdmin';

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const postId = readPositiveIdParam(event, 'id', 'شناسه نوشته نامعتبر است.');

  const db = getDb();
  const [post] = await db
    .select()
    .from(schema.posts)
    .where(eq(schema.posts.id, postId))
    .limit(1);

  if (!post) {
    throw createError({ statusCode: 404, message: 'نوشته مورد نظر یافت نشد.' });
  }

  const [termRows, commentRows] = await Promise.all([
    db
      .select({ termId: schema.postTerms.termId })
      .from(schema.postTerms)
      .where(eq(schema.postTerms.postId, post.id)),
    db
      .select({
        id: schema.comments.id,
        authorName: schema.comments.authorName,
        content: schema.comments.content,
        createdAt: schema.comments.createdAt,
        status: schema.comments.status,
      })
      .from(schema.comments)
      .where(eq(schema.comments.postId, post.id))
      .orderBy(desc(schema.comments.createdAt)),
  ]);

  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    content: post.content,
    excerpt: post.excerpt ?? null,
    thumbnail: post.thumbnail ?? null,
    status: post.status,
    viewCount: post.viewCount,
    videoLink: post.videoLink ?? null,
    redirectUrl: post.redirectUrl ?? null,
    ctaMode: post.ctaMode,
    ctaOverride: post.ctaOverride ?? null,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    categoryIds: termRows.map((t) => t.termId),
    comments: commentRows.map((c) => ({
      id: c.id,
      authorName: c.authorName,
      content: c.content,
      createdAt: c.createdAt.toISOString(),
      status: c.status,
    })),
  } satisfies AdminPostDetailDto;
});
