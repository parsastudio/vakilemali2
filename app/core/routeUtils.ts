const BYPASS_ROUTE_PREFIXES = [
  '/api/',
  '/_nuxt/',
  '/__nuxt',
  '/uploads/',
  '/admin',
  '/login',
  '/p/',
] as const;

const BYPASS_EXACT_ROUTES = new Set([
  '/sitemap.xml',
  '/robots.txt',
  '/favicon.ico',
]);

export function safeDecodeUriComponent(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function normalizePathname(rawPathname: string): string {
  const decoded = safeDecodeUriComponent(rawPathname);
  if (decoded.length > 1 && decoded.endsWith('/')) {
    return decoded.slice(0, -1);
  }
  return decoded;
}

export function isBypassedRoutePath(pathname: string): boolean {
  if (BYPASS_EXACT_ROUTES.has(pathname)) {
    return true;
  }
  return BYPASS_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
  );
}

export function normalizeBaseUrl(siteUrl: string): string {
  return siteUrl.replace(/\/+$/, '');
}

export function toAbsoluteUrl(
  baseUrl: string,
  pathOrUrl: string | null | undefined,
  fallbackPath = '/',
): string {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const candidate = pathOrUrl?.trim() || fallbackPath;
  if (/^https?:\/\//i.test(candidate)) {
    return candidate;
  }
  return `${cleanBase}${candidate.startsWith('/') ? '' : '/'}${candidate}`;
}

export function buildCanonicalUrl(
  siteUrl: string,
  pathname: string,
  queryParams?: Record<string, string | number | undefined | null>,
): string {
  const cleanBase = normalizeBaseUrl(siteUrl);
  const cleanPath = pathname === '/' ? '' : pathname.replace(/\/+$/, '');
  const search = new URLSearchParams();

  if (queryParams) {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined && value !== null && value !== '') {
        search.set(key, String(value));
      }
    }
  }

  const queryString = search.toString();
  return `${cleanBase}${cleanPath}${queryString ? `?${queryString}` : ''}`;
}

export function resolveTrailingSlashRedirect(
  rawPathname: string,
  search: string,
  staticRedirects: Readonly<Record<string, string>> = {},
): string | null {
  if (rawPathname.length <= 1 || !rawPathname.endsWith('/') || isBypassedRoutePath(rawPathname)) {
    return null;
  }

  const decodedPath = safeDecodeUriComponent(rawPathname);
  const trimmedDecoded = decodedPath.replace(/\/+$/, '') || '/';

  const staticTarget = staticRedirects[trimmedDecoded];
  if (staticTarget) {
    return encodeURI(staticTarget);
  }

  return `${encodeURI(trimmedDecoded)}${search}`;
}

const RESERVED_POST_SLUGS = new Set([
  'about-us',
  'contact',
  'articles',
  'tools',
  'login',
  'admin',
  'api',
  'uploads',
  'p',
  'sitemap.xml',
  'robots.txt',
  'favicon.ico',
  '_nuxt',
  '__nuxt',
]);

function hasAsciiControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) <= 0x1f) {
      return true;
    }
  }
  return false;
}

export function isValidSingleSegmentSlug(rawSlug: string): boolean {
  const trimmed = rawSlug.trim();
  if (!trimmed || trimmed === '.' || trimmed === '..') {
    return false;
  }
  return !/[/\\\s?#]/.test(trimmed) && !hasAsciiControlChar(trimmed);
}

export function isReservedPostSlug(rawSlug: string): boolean {
  return RESERVED_POST_SLUGS.has(rawSlug.trim().toLowerCase());
}

export function isSafeRedirectUrl(rawTarget: string): boolean {
  const trimmed = rawTarget.trim();
  if (!trimmed || trimmed.includes('\0') || /[\r\n]/.test(trimmed) || trimmed.startsWith('//')) {
    return false;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }
  return !/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed);
}

export function isSelfRedirectTarget(
  postSlug: string,
  redirectUrl: string | null | undefined,
): boolean {
  if (!redirectUrl) return false;
  const cleanSlug = safeDecodeUriComponent(postSlug).replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!cleanSlug) return false;

  const trimmed = redirectUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return false;
  }

  const cleanTarget = safeDecodeUriComponent(trimmed.split('#')[0]?.split('?')[0] ?? '')
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase();
  return cleanTarget === cleanSlug;
}
