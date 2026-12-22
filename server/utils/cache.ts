import { createHash } from 'node:crypto';
import { and, eq, inArray } from 'drizzle-orm';

interface CachedHtmlPage {
  html: string;
  etag: string;
  generatedAt: number;
}

export interface ExpiringCacheEntry<T> {
  value: T;
  expiresAt: number;
}

export const ISR_KEYS = {
  homePage: 'page:home:index',
  homeData: 'data:home:index',
  termsData: 'data:terms:index',
  sitemapData: 'data:sitemap:xml',
  toolsHub: 'page:tools:index',
} as const;

export const CACHE_KEYS = {
  mediaFilesIndex: 'media:files-index',
  mediaUsageIndex: 'media:usage-index',
} as const;

const inFlightTimeless = new Map<string, Promise<unknown>>();

export function isExpiringCacheEntry<T>(raw: unknown): raw is ExpiringCacheEntry<T> {
  return (
    raw !== null &&
    typeof raw === 'object' &&
    'expiresAt' in raw &&
    'value' in raw &&
    typeof (raw as { expiresAt: unknown }).expiresAt === 'number'
  );
}

export function isExpiringEntryValid<T>(
  raw: unknown,
  nowMs = Date.now(),
): raw is ExpiringCacheEntry<T> {
  return isExpiringCacheEntry<T>(raw) && nowMs < raw.expiresAt;
}

export async function getExpiringCacheItem<T>(
  key: string,
  nowMs = Date.now(),
): Promise<T | null> {
  const storage = useStorage('cache');
  const raw = await storage.getItem<unknown>(key);
  if (raw === null || raw === undefined) {
    return null;
  }
  if (!isExpiringEntryValid<T>(raw, nowMs)) {
    await storage.removeItem(key);
    return null;
  }
  return raw.value;
}

export async function setExpiringCacheItem<T>(
  key: string,
  value: T,
  ttlSeconds: number,
  nowMs = Date.now(),
): Promise<void> {
  const safeTtlSeconds = Math.max(1, Math.floor(ttlSeconds));
  const storage = useStorage('cache');
  await storage.setItem<ExpiringCacheEntry<T>>(
    key,
    {
      value,
      expiresAt: nowMs + safeTtlSeconds * 1000,
    },
    { ttl: safeTtlSeconds },
  );
}

export async function removeExpiringCacheItem(key: string): Promise<void> {
  await useStorage('cache').removeItem(key);
}

export function isIsrEnabledForRuntime(): boolean {
  if (process.env.NUXT_DISABLE_ISR === 'true') {
    return false;
  }
  return process.env.NODE_ENV === 'production' || process.env.NUXT_ENABLE_ISR === 'true';
}

export async function getTimelessCached<T>(
  key: string,
  compute: () => Promise<T>,
): Promise<T> {
  const storage = useStorage('isr');
  const existing = await storage.getItem<T>(key);
  if (existing !== null && existing !== undefined) {
    return existing;
  }

  const pending = inFlightTimeless.get(key) as Promise<T> | undefined;
  if (pending) {
    return pending;
  }

  const task = (async () => {
    const fresh = await compute();
    try {
      await storage.setItem(key, fresh as object);
    } catch (error) {
      logServerError('isr.data_save_failed', error, { key });
    }
    return fresh;
  })().finally(() => {
    inFlightTimeless.delete(key);
  });

  inFlightTimeless.set(key, task);
  return task;
}

export async function getIsrHtmlPage(key: string): Promise<CachedHtmlPage | null> {
  const storage = useStorage('isr');
  const entry = await storage.getItem<CachedHtmlPage>(key);
  if (!entry || typeof entry.html !== 'string' || !entry.html) {
    return null;
  }
  return entry;
}

export async function saveIsrHtmlPage(key: string, html: string): Promise<void> {
  const storage = useStorage('isr');
  const etag = `W/"${createHash('sha256').update(html, 'utf8').digest('hex').slice(0, 16)}"`;
  await storage.setItem(key, {
    html,
    etag,
    generatedAt: Date.now(),
  } satisfies CachedHtmlPage);
}

async function removeByPrefix(prefix: string): Promise<void> {
  const storage = useStorage('isr');
  const keys = await storage.getKeys(prefix);
  if (keys.length === 0) return;
  await Promise.all(keys.map((key) => storage.removeItem(key)));
}

async function invalidatePostSlugs(slugs: readonly string[]): Promise<void> {
  const storage = useStorage('isr');
  const uniqueSlugs = Array.from(new Set(slugs.map((s) => s.trim()).filter(Boolean)));
  if (uniqueSlugs.length === 0) return;

  await Promise.all(
    uniqueSlugs.flatMap((slug) => [
      storage.removeItem(buildPostPageIsrKey(slug)),
      storage.removeItem(buildPostDataIsrKey(slug)),
    ]),
  );
}

async function invalidateGlobalListCaches(): Promise<void> {
  const storage = useStorage('isr');
  await Promise.all([
    storage.removeItem(ISR_KEYS.homePage),
    storage.removeItem(ISR_KEYS.homeData),
    storage.removeItem(ISR_KEYS.sitemapData),
    removeByPrefix('page:articles'),
    removeByPrefix('data:articles'),
  ]);
}

async function findSlugsForCategories(categoryIds: readonly number[]): Promise<string[]> {
  const uniqueIds = Array.from(new Set(categoryIds.filter((id) => id > 0)));
  if (uniqueIds.length === 0) return [];

  const db = getDb();
  const rows = await db
    .select({ slug: schema.posts.slug })
    .from(schema.posts)
    .innerJoin(schema.postTerms, eq(schema.posts.id, schema.postTerms.postId))
    .where(and(inArray(schema.postTerms.termId, uniqueIds), eq(schema.posts.status, 'published')));

  return rows.map((r) => r.slug);
}

async function invalidatePostTargets(options: {
  postIds?: readonly number[];
  slugs?: readonly string[];
  categoryIds?: readonly number[];
}): Promise<void> {
  const storage = useStorage('isr');
  const uniquePostIds = Array.from(new Set((options.postIds ?? []).filter((id) => id > 0)));
  const relatedSlugs = await findSlugsForCategories(options.categoryIds ?? []);

  await Promise.all([
    ...uniquePostIds.flatMap((id) => [
      storage.removeItem(buildShortlinkIsrKey(id)),
      storage.removeItem(buildCommentsDataIsrKey(id)),
    ]),
    removeExpiringCacheItem(CACHE_KEYS.mediaUsageIndex),
    invalidatePostSlugs([...(options.slugs ?? []), ...relatedSlugs]),
    invalidateGlobalListCaches(),
  ]);
}

export async function invalidateForPostMutation(options: {
  postId?: number;
  oldSlug?: string | null;
  newSlug?: string | null;
  categoryIds?: readonly number[];
}): Promise<void> {
  await invalidatePostTargets({
    postIds: options.postId ? [options.postId] : [],
    slugs: [
      ...(options.oldSlug ? [options.oldSlug] : []),
      ...(options.newSlug ? [options.newSlug] : []),
    ],
    categoryIds: options.categoryIds,
  });
}

export async function invalidateForPostsBulk(
  slugs: readonly string[],
  categoryIds: readonly number[],
  postIds: readonly number[] = [],
): Promise<void> {
  await invalidatePostTargets({ postIds, slugs, categoryIds });
}

export async function invalidateForTermMutation(affectedPostSlugs: readonly string[] = []): Promise<void> {
  const storage = useStorage('isr');
  await Promise.all([
    storage.removeItem(ISR_KEYS.termsData),
    invalidatePostSlugs(affectedPostSlugs),
    invalidateGlobalListCaches(),
  ]);
}

export async function invalidateForCommentMutation(
  targets: ReadonlyArray<{ postId: number; slug: string }>,
): Promise<void> {
  const storage = useStorage('isr');
  const uniquePostIds = Array.from(new Set(targets.map((t) => t.postId)));
  const uniqueSlugs = Array.from(new Set(targets.map((t) => t.slug)));

  await Promise.all([
    ...uniquePostIds.map((postId) => storage.removeItem(buildCommentsDataIsrKey(postId))),
    invalidatePostSlugs(uniqueSlugs),
  ]);
}

export async function invalidateCommentByPostId(postId: number): Promise<void> {
  const postSlug = await getPostSlugById(postId);
  if (postSlug) {
    await invalidateForCommentMutation([{ postId, slug: postSlug }]);
  }
}
