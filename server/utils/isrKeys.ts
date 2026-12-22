import { createHash } from 'node:crypto';
import { isBypassedRoutePath, normalizePathname } from '~/core/routeUtils';
import { getLiveTools, getToolBySlug } from '~/core/tools/registry';
import { ISR_KEYS } from '#server/utils/cache';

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

export function buildToolPageIsrKey(slug: string): string {
  return `page:tools:${hashCacheSegment(slug)}`;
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

function buildArticlesPageIsrKey(searchParams: URLSearchParams): string | null {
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

export function classifyPublicPageForIsr(
  rawPathname: string,
  searchParams: URLSearchParams,
): string | null {
  if (searchParams.get('preview') === 'true') {
    return null;
  }

  const pathname = normalizePathname(rawPathname);

  if (isBypassedRoutePath(pathname)) {
    return null;
  }

  const lastSegment = pathname.split('/').pop() || '';
  if (lastSegment.includes('.')) {
    return null;
  }

  if (pathname === '/') {
    return ISR_KEYS.homePage;
  }

  if (pathname === '/about-us' || pathname === '/contact') {
    return `page:static:${pathname.slice(1)}`;
  }

  if (pathname === '/articles') {
    return buildArticlesPageIsrKey(searchParams);
  }

  if (pathname === '/tools') {
    return getLiveTools().length > 0 ? ISR_KEYS.toolsHub : null;
  }

  if (pathname.startsWith('/tools/')) {
    const toolSlug = pathname.slice('/tools/'.length);
    if (!toolSlug || toolSlug.includes('/')) {
      return null;
    }
    const tool = getToolBySlug(toolSlug);
    return tool && tool.status === 'live' ? buildToolPageIsrKey(toolSlug) : null;
  }

  const slug = pathname.replace(/^\/+/, '');
  if (!slug || slug.includes('/')) {
    return null;
  }

  return buildPostPageIsrKey(slug);
}
