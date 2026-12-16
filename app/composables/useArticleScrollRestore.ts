import {
  createScrollSnapshot,
  normalizeScrollPath,
  resolveTargetScrollY,
  shouldRestoreArticleScroll,
  upsertScrollStoreEntry,
} from '~/core/scrollRestore';
import {
  ARTICLE_SCROLL_STORAGE_KEY,
  ArticleScrollStoreSchema,
  NavigationKindSchema,
  type ArticleScrollStore,
  type NavigationKind,
} from '~/domain/scroll';

const SAVE_THROTTLE_MS = 200;

function readScrollStore(): ArticleScrollStore {
  if (!import.meta.client) {
    return { lastActivePath: null, entries: {} };
  }

  try {
    const raw = sessionStorage.getItem(ARTICLE_SCROLL_STORAGE_KEY);
    if (!raw) {
      return { lastActivePath: null, entries: {} };
    }
    const parsedJson: unknown = JSON.parse(raw);
    const validated = ArticleScrollStoreSchema.safeParse(parsedJson);
    return validated.success ? validated.data : { lastActivePath: null, entries: {} };
  } catch {
    return { lastActivePath: null, entries: {} };
  }
}

function writeScrollStore(store: ArticleScrollStore): void {
  if (!import.meta.client) return;
  try {
    sessionStorage.setItem(ARTICLE_SCROLL_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function getNavigationDetails(currentPath: string): {
  navigationType: NavigationKind;
  matchesInitialEntryPath: boolean;
} {
  if (!import.meta.client || typeof performance === 'undefined') {
    return { navigationType: 'unknown', matchesInitialEntryPath: false };
  }

  const entries = performance.getEntriesByType('navigation');
  const firstEntry = entries[0] as PerformanceNavigationTiming | undefined;
  if (!firstEntry) {
    return { navigationType: 'unknown', matchesInitialEntryPath: false };
  }

  const parsedType = NavigationKindSchema.safeParse(firstEntry.type);
  const navigationType: NavigationKind = parsedType.success ? parsedType.data : 'unknown';

  let matchesInitialEntryPath = false;
  try {
    const entryUrl = new URL(firstEntry.name, window.location.origin);
    matchesInitialEntryPath =
      normalizeScrollPath(entryUrl.pathname) === normalizeScrollPath(currentPath);
  } catch {
    matchesInitialEntryPath = false;
  }

  return { navigationType, matchesInitialEntryPath };
}

export function useArticleScrollRestore(activePath: Ref<string | null>) {
  const route = useRoute();
  const hasConsumedInitialLoad = useState<boolean>('article-scroll-initial-consumed', () => false);

  let throttleTimer: ReturnType<typeof setTimeout> | null = null;
  let rafId: number | null = null;
  let previousScrollRestoration: ScrollRestoration | null = null;
  let userInteractedSinceRestore = false;

  const persistCurrentPosition = (targetPath: string | null): void => {
    if (!import.meta.client || !targetPath) return;

    const snapshot = createScrollSnapshot({
      path: targetPath,
      scrollY: window.scrollY,
      docHeight: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
      viewportWidth: window.innerWidth,
    });

    const currentStore = readScrollStore();
    const nextStore = upsertScrollStoreEntry(currentStore, targetPath, snapshot);
    writeScrollStore(nextStore);
  };

  const scheduleSave = (): void => {
    userInteractedSinceRestore = true;
    if (throttleTimer !== null) return;
    throttleTimer = setTimeout(() => {
      throttleTimer = null;
      persistCurrentPosition(activePath.value);
    }, SAVE_THROTTLE_MS);
  };

  const markUserInteraction = (): void => {
    userInteractedSinceRestore = true;
  };

  const handleVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') {
      persistCurrentPosition(activePath.value);
    }
  };

  const handlePageHide = (): void => {
    persistCurrentPosition(activePath.value);
  };

  const restoreScrollIfEligible = async (targetPath: string): Promise<void> => {
    const { navigationType, matchesInitialEntryPath } = getNavigationDetails(targetPath);
    const isInitialClientLoad = !hasConsumedInitialLoad.value && matchesInitialEntryPath;
    hasConsumedInitialLoad.value = true;

    const store = readScrollStore();
    const normalizedPath = normalizeScrollPath(targetPath);
    const snapshot = store.entries[normalizedPath];

    const shouldRestore = shouldRestoreArticleScroll({
      snapshot,
      currentPath: targetPath,
      hash: route.hash,
      isInitialClientLoad,
      navigationType,
      lastActivePath: store.lastActivePath,
    });

    if (!shouldRestore || !snapshot) {
      writeScrollStore(upsertScrollStoreEntry(store, targetPath, null));
      return;
    }

    await nextTick();
    if (!import.meta.client) return;

    userInteractedSinceRestore = false;
    const applyRestore = (): void => {
      if (userInteractedSinceRestore) return;
      const targetY = resolveTargetScrollY({
        snapshot,
        currentDocHeight: document.documentElement.scrollHeight,
        currentViewportHeight: window.innerHeight,
        currentViewportWidth: window.innerWidth,
      });
      if (targetY > 0) {
        window.scrollTo({ top: targetY, left: 0, behavior: 'instant' });
      }
    };

    applyRestore();
    rafId = window.requestAnimationFrame(() => {
      rafId = null;
      applyRestore();
    });
  };

  onMounted(() => {
    if (!import.meta.client) return;

    if ('scrollRestoration' in window.history) {
      previousScrollRestoration = window.history.scrollRestoration;
      window.history.scrollRestoration = 'manual';
    }

    if (activePath.value) {
      void restoreScrollIfEligible(activePath.value);
    }

    window.addEventListener('scroll', scheduleSave, { passive: true });
    window.addEventListener('wheel', markUserInteraction, { passive: true });
    window.addEventListener('touchstart', markUserInteraction, { passive: true });
    window.addEventListener('keydown', markUserInteraction, { passive: true });
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);
  });

  onBeforeUnmount(() => {
    if (!import.meta.client) return;

    if (throttleTimer !== null) {
      clearTimeout(throttleTimer);
      throttleTimer = null;
    }
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }

    persistCurrentPosition(activePath.value);

    window.removeEventListener('scroll', scheduleSave);
    window.removeEventListener('wheel', markUserInteraction);
    window.removeEventListener('touchstart', markUserInteraction);
    window.removeEventListener('keydown', markUserInteraction);
    window.removeEventListener('pagehide', handlePageHide);
    document.removeEventListener('visibilitychange', handleVisibilityChange);

    if (previousScrollRestoration !== null && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = previousScrollRestoration;
      previousScrollRestoration = null;
    }
  });
}
