import { and, eq } from 'drizzle-orm';

const LEGACY_STATIC_REDIRECTS: Record<string, string> = {
  '/مدارک-لازم-برای-انحصار-وراثت-و-مراحل-قا': '/مراحل-و-مدارک-لازم-برای-انحصار-وراثت',
  '/articles/مراحل-شکایت-چک-برگشتی': '/articles/صفر-تا-صد-شکایت-چک',
};

export default defineEventHandler(async (event) => {
  const url = getRequestURL(event);
  const rawPath = url.pathname;

  if (
    rawPath.startsWith('/api/') ||
    rawPath.startsWith('/_nuxt/') ||
    rawPath.startsWith('/uploads/') ||
    rawPath.startsWith('/admin') ||
    rawPath === '/login' ||
    rawPath === '/sitemap.xml' ||
    rawPath === '/robots.txt'
  ) {
    return;
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    decodedPath = rawPath;
  }

  const staticTarget = LEGACY_STATIC_REDIRECTS[decodedPath];
  if (staticTarget) {
    return sendRedirect(event, encodeURI(staticTarget), 301);
  }

  if (decodedPath.startsWith('/wp-content/uploads/')) {
    const assetPath = decodedPath.slice('/wp-content/uploads/'.length);
    return sendRedirect(event, encodeURI(`/uploads/${assetPath}`), 301);
  }

  if (decodedPath === '/') {
    const legacyPostIdRaw = url.searchParams.get('p');
    if (legacyPostIdRaw && /^\d+$/.test(legacyPostIdRaw)) {
      const legacyId = Number(legacyPostIdRaw);
      const db = getDb();
      const [found] = await db
        .select({
          slug: schema.posts.slug,
          redirectUrl: schema.posts.redirectUrl,
        })
        .from(schema.posts)
        .where(and(eq(schema.posts.id, legacyId), eq(schema.posts.status, 'published')))
        .limit(1);

      if (found) {
        const target = found.redirectUrl?.trim()
          ? found.redirectUrl.startsWith('http') || found.redirectUrl.startsWith('/')
            ? found.redirectUrl
            : `/${found.redirectUrl}`
          : `/${found.slug}`;
        return sendRedirect(event, encodeURI(target), 301);
      }
    }
  }
});
