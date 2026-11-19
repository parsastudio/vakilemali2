interface CachedEnvelope<T> {
  value: T;
  expiresAt: number;
}

export const CACHE_KEYS = {
  homePosts: 'page:home-posts',
  publicTerms: 'page:public-terms',
  sitemapXml: 'page:sitemap-xml',
} as const;

export async function getCachedOrCompute<T>(
  key: string,
  ttlSeconds: number,
  compute: () => Promise<T>,
): Promise<T> {
  const storage = useStorage('cache');
  const now = Date.now();

  const cached = await storage.getItem<CachedEnvelope<T>>(key);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const fresh = await compute();
  await storage.setItem(
    key,
    {
      value: fresh,
      expiresAt: now + ttlSeconds * 1000,
    } satisfies CachedEnvelope<T>,
    { ttl: ttlSeconds },
  );

  return fresh;
}

export async function invalidatePublicContentCaches(): Promise<void> {
  const storage = useStorage('cache');
  await Promise.all([
    storage.removeItem(CACHE_KEYS.homePosts),
    storage.removeItem(CACHE_KEYS.publicTerms),
    storage.removeItem(CACHE_KEYS.sitemapXml),
  ]);
}
