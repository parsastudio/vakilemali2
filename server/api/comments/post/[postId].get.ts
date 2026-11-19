import { and, asc, eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';
import { CommentListResponseDtoSchema } from '~/domain/comment';
import { getDb, schema } from '../../../db';
import { toPublicCommentDto } from '../../../utils/dto';

export default defineEventHandler(async (event) => {
  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'postId'));
  if (!idParsed.success) {
    throw createError({ statusCode: 400, message: 'شناسه مقاله نامعتبر است.' });
  }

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
    .where(and(eq(schema.comments.postId, idParsed.data), eq(schema.comments.status, 'approved')))
    .orderBy(asc(schema.comments.createdAt));

  const safeComments = rows.map(toPublicCommentDto);
  return CommentListResponseDtoSchema.parse({
    totalCount: safeComments.length,
    comments: safeComments,
  });
});
