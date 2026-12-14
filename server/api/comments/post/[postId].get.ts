import { and, asc, eq } from 'drizzle-orm';
import { CommentListResponseDtoSchema } from '~/domain/comment';

export default defineEventHandler(async (event) => {
  const postId = readPositiveIdParam(event, 'postId', 'شناسه مقاله نامعتبر است.');

  setResponseHeader(event, 'Cache-Control', 'public, max-age=0, must-revalidate');

  return getTimelessCached(buildCommentsDataIsrKey(postId), async () => {
    const db = getDb();
    const rows = await db
      .select({
        id: schema.comments.id,
        parentId: schema.comments.parentId,
        authorName: schema.comments.authorName,
        content: schema.comments.content,
        createdAt: schema.comments.createdAt,
      })
      .from(schema.comments)
      .where(and(eq(schema.comments.postId, postId), eq(schema.comments.status, 'approved')))
      .orderBy(asc(schema.comments.createdAt));

    const safeComments = rows.map(toPublicCommentDto);
    return CommentListResponseDtoSchema.parse({
      totalCount: safeComments.length,
      comments: safeComments,
    });
  });
});
