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

  const storage = useStorage('isr');
  const cacheKey = buildShortlinkIsrKey(postId);
  let target: string | null = null;

  const cached = await storage.getItem<CachedShortlinkTarget>(cacheKey);
  if (cached && typeof cached.target === 'string' && cached.target) {
    target = cached.target;
  } else {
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

    if (found) {
      const trimmedRedirect = found.redirectUrl?.trim() ?? '';
      if (trimmedRedirect) {
        target = normalizeRedirectTarget(trimmedRedirect);
      } else if (found.status === 'published') {
        target = `/${found.slug}`;
      }
    }

    if (target) {
      try {
        await storage.setItem(cacheKey, { target } satisfies CachedShortlinkTarget);
      } catch (error) {
        logServerError('isr.shortlink_save_failed', error, { postId });
      }
    }
  }

  if (!target) {
    throw createError({ statusCode: 404, message: 'مقاله مورد نظر یافت نشد.' });
  }

  setResponseHeader(event, 'X-Robots-Tag', 'noindex, follow');
  setResponseHeader(event, 'Cache-Control', 'public, max-age=300, must-revalidate');

  return sendRedirect(event, encodeRedirectTarget(target), 301);
});
