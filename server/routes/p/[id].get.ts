import { and, eq } from 'drizzle-orm';
import { PositiveIdSchema } from '~/domain/common';

interface CachedShortlinkTarget {
  target: string | null;
}

function safeEncodeRedirectLocation(rawTarget: string): string {
  try {
    return encodeURI(decodeURI(rawTarget));
  } catch {
    return encodeURI(rawTarget);
  }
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
          redirectUrl: schema.posts.redirectUrl,
        })
        .from(schema.posts)
        .where(and(eq(schema.posts.id, postId), eq(schema.posts.status, 'published')))
        .limit(1);

      if (!found) {
        return { target: null };
      }

      const trimmedRedirect = found.redirectUrl?.trim() ?? '';
      const target = trimmedRedirect
        ? trimmedRedirect.startsWith('http://') ||
          trimmedRedirect.startsWith('https://') ||
          trimmedRedirect.startsWith('/')
          ? trimmedRedirect
          : `/${trimmedRedirect}`
        : `/${found.slug}`;

      return { target };
    },
  );

  if (!cached.target) {
    throw createError({ statusCode: 404, message: 'مقاله مورد نظر یافت نشد.' });
  }

  setResponseHeader(event, 'X-Robots-Tag', 'noindex, follow');
  setResponseHeader(event, 'Cache-Control', 'public, max-age=300, must-revalidate');

  return sendRedirect(event, safeEncodeRedirectLocation(cached.target), 301);
});
