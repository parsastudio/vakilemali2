export const BYPASS_ROUTE_PREFIXES = [
  '/api/',
  '/_nuxt/',
  '/__nuxt',
  '/uploads/',
  '/admin',
  '/login',
  '/p/',
] as const;

export const BYPASS_EXACT_ROUTES = new Set([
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

export function buildCanonicalUrl(
  siteUrl: string,
  pathname: string,
  queryParams?: Record<string, string | number | undefined | null>,
): string {
  const cleanBase = siteUrl.replace(/\/+$/, '');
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
