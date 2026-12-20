import { eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';

interface CachedShortlinkTarget {
  target: string | null;
}

export default defineEventHandler(async (event) => {
  const idParsed = PositiveIdSchema.safeParse(getRouterParam(event, 'id'));
  if (!idParsed.success) {
    throw createError({ statusCode: 404, message: 'مقاله مورد نظر یافت نشد.' });
  }
  const postId = idParsed.data;

  const cached = await getTimelessCached<CachedShortlinkTarget>(
    buildShortlinkIsrKey(postId),
    async () => {
      const db = getDb();
      const [found] = await db
        .select({
          slug: schema.posts.slug,
          status: schema.posts.status,
          redirectUrl: schema.posts.redirectUrl,
        })
        .from(schema.posts)
        .where(eq(schema.posts.id, postId))
        .limit(1);

      if (!found) {
        return { target: null };
      }

      const trimmedRedirect = found.redirectUrl?.trim() ?? '';
      if (trimmedRedirect) {
        return { target: normalizeRedirectTarget(trimmedRedirect) };
      }

      if (found.status !== 'published') {
        return { target: null };
      }

      return { target: `/${found.slug}` };
    },
  );

  if (!cached.target) {
    throw createError({ statusCode: 404, message: 'مقاله مورد نظر یافت نشد.' });
  }

  setResponseHeader(event, 'X-Robots-Tag', 'noindex, follow');
  setResponseHeader(event, 'Cache-Control', 'public, max-age=300, must-revalidate');

  return sendRedirect(event, encodeRedirectTarget(cached.target), 301);
});
