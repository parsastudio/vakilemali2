import { createHash } from 'node:crypto';

export type IsrPageKind = 'home' | 'static' | 'articles' | 'post';

export interface IsrPageDescriptor {
  kind: IsrPageKind;
  key: string;
  canonicalPath: string;
}

export function hashCacheSegment(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex').slice(0, 32);
}

export function buildPostPageIsrKey(slug: string): string {
  return `page:post:${hashCacheSegment(slug)}`;
}

export function buildPostDataIsrKey(slug: string): string {
  return `data:post:${hashCacheSegment(slug)}`;
}

export function buildCommentsDataIsrKey(postId: number): string {
  return `data:comments:${postId}`;
}

export function buildShortlinkIsrKey(postId: number): string {
  return `shortlink:post:${postId}`;
}

export function buildArticlesArchiveQueryHash(params: {
  page: number;
  limit: number;
  sort: string;
  category: string;
}): string {
  const normalized = JSON.stringify({
    page: params.page,
    limit: params.limit,
    sort: params.sort,
    category: params.category,
  });
  return hashCacheSegment(normalized);
}

export function buildArticlesPageIsrKey(searchParams: URLSearchParams): string | null {
  const sort = searchParams.get('sort') || 'newest';
  if (sort === 'random') {
    return null;
  }

  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const category = (searchParams.get('category') || '').trim();
  const hash = buildArticlesArchiveQueryHash({
    page,
    limit: 24,
    sort: sort === 'popular' ? 'popular' : 'newest',
    category,
  });

  return `page:articles:${hash}`;
}

const BYPASS_PREFIXES = ['/api/', '/_nuxt/', '/__nuxt', '/uploads/', '/admin', '/login', '/p/'];
const BYPASS_EXACT = new Set(['/sitemap.xml', '/robots.txt', '/favicon.ico']);

export function classifyPublicPageForIsr(
  rawPathname: string,
  searchParams: URLSearchParams,
): IsrPageDescriptor | null {
  let pathname = rawPathname;
  try {
    pathname = decodeURIComponent(rawPathname);
  } catch {
    pathname = rawPathname;
  }

  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }

  if (BYPASS_EXACT.has(pathname)) {
    return null;
  }

  if (BYPASS_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix))) {
    return null;
  }

  const lastSegment = pathname.split('/').pop() || '';
  if (lastSegment.includes('.') && !pathname.startsWith('/articles')) {
    return null;
  }

  if (pathname === '/') {
    return {
      kind: 'home',
      key: 'page:home:index',
      canonicalPath: '/',
    };
  }

  if (pathname === '/about-us' || pathname === '/contact') {
    return {
      kind: 'static',
      key: `page:static:${pathname.slice(1)}`,
      canonicalPath: pathname,
    };
  }

  if (pathname === '/articles') {
    const key = buildArticlesPageIsrKey(searchParams);
    if (!key) {
      return null;
    }
    return {
      kind: 'articles',
      key,
      canonicalPath: pathname,
    };
  }

  const slug = pathname.replace(/^\/+/, '');
  if (!slug || slug.includes('/')) {
    return null;
  }

  return {
    kind: 'post',
    key: buildPostPageIsrKey(slug),
    canonicalPath: pathname,
  };
}
