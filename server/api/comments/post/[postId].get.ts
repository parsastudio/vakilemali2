import { and, asc, eq } from 'drizzle-orm';
import type { CommentListResponseDto } from '~/domain/comment';

export default defineEventHandler(async (event) => {
  const postId = readPositiveIdParam(event, 'postId', 'شناسه مقاله نامعتبر است.');
  const config = useRuntimeConfig(event);
  const lawyerName = (config.public.lawyerName || 'مرضیه توانگر').trim();

  setResponseHeader(event, 'Cache-Control', 'public, max-age=0, must-revalidate');

  return getTimelessCached(buildCommentsDataIsrKey(postId), async () => {
    const db = getDb();
    const rows = await db
      .select({
        id: schema.comments.id,
        parentId: schema.comments.parentId,
        authorName: schema.comments.authorName,
        authorIp: schema.comments.authorIp,
        content: schema.comments.content,
        createdAt: schema.comments.createdAt,
      })
      .from(schema.comments)
      .where(and(eq(schema.comments.postId, postId), eq(schema.comments.status, 'approved')))
      .orderBy(asc(schema.comments.createdAt));

    const safeComments = rows.map((row) => {
      const cleanName = row.authorName.trim();
      const matchesLawyer =
        cleanName.includes(lawyerName) ||
        cleanName.includes('وکیل مالی') ||
        cleanName === 'ادمین' ||
        cleanName === 'مدیر سایت';

      return toPublicCommentDto({
        id: row.id,
        parentId: row.parentId,
        authorName: row.authorName,
        content: row.content,
        createdAt: row.createdAt,
        isOfficialReply: row.parentId !== null && row.authorIp === null && matchesLawyer,
      });
    });

    return {
      totalCount: safeComments.length,
      comments: safeComments,
    } satisfies CommentListResponseDto;
  });
});
