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
