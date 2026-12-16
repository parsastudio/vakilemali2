import { describe, expect, it } from 'vitest';
import {
  calculateScrollRatio,
  createScrollSnapshot,
  normalizeScrollPath,
  resolveTargetScrollY,
  shouldRestoreArticleScroll,
  upsertScrollStoreEntry,
} from '~/core/scrollRestore';
import {
  ArticleScrollSnapshotSchema,
  ArticleScrollStoreSchema,
  SCROLL_RESTORE_MAX_AGE_MS,
} from '~/domain/scroll';

describe('core/scrollRestore', () => {
  it('normalizes encoded and decoded Persian paths consistently', () => {
    expect(normalizeScrollPath('/%DA%86%DA%A9-%D8%A8%D8%B1%DA%AF%D8%B4%D8%AA%DB%8C/')).toBe(
      '/چک-برگشتی',
    );
    expect(normalizeScrollPath('/چک-برگشتی?utm_source=google#toc-2')).toBe('/چک-برگشتی');
  });

  it('ignores tiny scrolls near the top and captures valid snapshots', () => {
    expect(
      createScrollSnapshot({
        path: '/چک-برگشتی',
        scrollY: 80,
        docHeight: 4000,
        viewportHeight: 800,
        viewportWidth: 1280,
      }),
    ).toBeNull();

    const snap = createScrollSnapshot({
      path: '/چک-برگشتی',
      scrollY: 1600,
      docHeight: 4000,
      viewportHeight: 800,
      viewportWidth: 1280,
      nowMs: 1_000_000,
    });

    expect(snap).not.toBeNull();
    expect(ArticleScrollSnapshotSchema.safeParse(snap).success).toBe(true);
    expect(snap?.scrollRatio).toBe(0.5);
    expect(calculateScrollRatio(1600, 4000, 800)).toBe(0.5);
  });

  it('restores on initial reload/back_forward/same-URL enter and skips hash or SPA links', () => {
    const now = 2_000_000;
    const snap = createScrollSnapshot({
      path: '/چک-برگشتی',
      scrollY: 1400,
      docHeight: 4000,
      viewportHeight: 800,
      viewportWidth: 390,
      nowMs: now - 5_000,
    });

    expect(
      shouldRestoreArticleScroll({
        snapshot: snap,
        currentPath: '/%DA%86%DA%A9-%D8%A8%D8%B1%DA%AF%D8%B4%D8%AA%DB%8C',
        hash: '',
        isInitialClientLoad: true,
        navigationType: 'reload',
        lastActivePath: '/چک-برگشتی',
        nowMs: now,
      }),
    ).toBe(true);

    expect(
      shouldRestoreArticleScroll({
        snapshot: snap,
        currentPath: '/چک-برگشتی',
        hash: '',
        isInitialClientLoad: true,
        navigationType: 'navigate',
        lastActivePath: '/چک-برگشتی',
        nowMs: now,
      }),
    ).toBe(true);

    expect(
      shouldRestoreArticleScroll({
        snapshot: snap,
        currentPath: '/چک-برگشتی',
        hash: '#toc-2',
        isInitialClientLoad: true,
        navigationType: 'reload',
        lastActivePath: '/چک-برگشتی',
        nowMs: now,
      }),
    ).toBe(false);

    expect(
      shouldRestoreArticleScroll({
        snapshot: snap,
        currentPath: '/چک-برگشتی',
        hash: '',
        isInitialClientLoad: false,
        navigationType: 'reload',
        lastActivePath: '/چک-برگشتی',
        nowMs: now,
      }),
    ).toBe(false);

    expect(
      shouldRestoreArticleScroll({
        snapshot: snap,
        currentPath: '/چک-برگشتی',
        hash: '',
        isInitialClientLoad: true,
        navigationType: 'reload',
        lastActivePath: '/چک-برگشتی',
        nowMs: now + SCROLL_RESTORE_MAX_AGE_MS + 1,
      }),
    ).toBe(false);
  });

  it('uses pixel-exact position on matching viewport and proportional ratio after resize', () => {
    const snap = createScrollSnapshot({
      path: '/check-bounce',
      scrollY: 1600,
      docHeight: 4000,
      viewportHeight: 800,
      viewportWidth: 1280,
    })!;

    expect(
      resolveTargetScrollY({
        snapshot: snap,
        currentDocHeight: 4020,
        currentViewportHeight: 800,
        currentViewportWidth: 1280,
      }),
    ).toBe(1600);

    expect(
      resolveTargetScrollY({
        snapshot: snap,
        currentDocHeight: 5800,
        currentViewportHeight: 800,
        currentViewportWidth: 390,
      }),
    ).toBe(2500);
  });

  it('prunes old entries and removes cleared paths from store cleanly', () => {
    const emptyStore = ArticleScrollStoreSchema.parse({});
    const snap = createScrollSnapshot({
      path: '/post-a',
      scrollY: 500,
      docHeight: 3000,
      viewportHeight: 800,
      viewportWidth: 1200,
      nowMs: 1000,
    })!;

    const populated = upsertScrollStoreEntry(emptyStore, '/post-a', snap);
    expect(populated.entries['/post-a']?.scrollY).toBe(500);

    const cleared = upsertScrollStoreEntry(populated, '/post-a', null);
    expect(cleared.entries['/post-a']).toBeUndefined();
    expect(cleared.lastActivePath).toBe('/post-a');
  });
});
