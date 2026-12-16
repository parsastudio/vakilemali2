import { normalizePathname } from '~/core/routeUtils';
import {
  MAX_STORED_SCROLL_ENTRIES,
  SCROLL_RESTORE_MAX_AGE_MS,
  SCROLL_RESTORE_MIN_Y,
  type ArticleScrollSnapshot,
  type ArticleScrollStore,
  type NavigationKind,
} from '~/domain/scroll';

export function normalizeScrollPath(rawPath: string): string {
  const cleanPath = rawPath.split('#')[0]?.split('?')[0] ?? '/';
  return normalizePathname(cleanPath || '/');
}

export function calculateScrollRatio(
  scrollY: number,
  docHeight: number,
  viewportHeight: number,
): number {
  const maxScrollable = Math.max(0, docHeight - viewportHeight);
  if (maxScrollable <= 0 || scrollY <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, scrollY / maxScrollable));
}

export function createScrollSnapshot(params: {
  path: string;
  scrollY: number;
  docHeight: number;
  viewportHeight: number;
  viewportWidth: number;
  nowMs?: number;
}): ArticleScrollSnapshot | null {
  if (
    !Number.isFinite(params.scrollY) ||
    params.scrollY < SCROLL_RESTORE_MIN_Y ||
    !Number.isFinite(params.docHeight) ||
    params.docHeight <= 0 ||
    !Number.isFinite(params.viewportWidth) ||
    params.viewportWidth <= 0
  ) {
    return null;
  }

  return {
    path: normalizeScrollPath(params.path),
    scrollY: Math.round(params.scrollY),
    scrollRatio: calculateScrollRatio(params.scrollY, params.docHeight, params.viewportHeight),
    viewportWidth: Math.round(params.viewportWidth),
    docHeight: Math.round(params.docHeight),
    savedAt: params.nowMs ?? Date.now(),
  };
}

export function upsertScrollStoreEntry(
  store: ArticleScrollStore,
  path: string,
  snapshot: ArticleScrollSnapshot | null,
): ArticleScrollStore {
  const normalizedPath = normalizeScrollPath(path);
  const nextEntries: Record<string, ArticleScrollSnapshot> = { ...store.entries };

  if (snapshot === null) {
    delete nextEntries[normalizedPath];
    return {
      lastActivePath: normalizedPath,
      entries: nextEntries,
    };
  }

  nextEntries[normalizedPath] = snapshot;

  const sortedEntries = Object.entries(nextEntries)
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .slice(0, MAX_STORED_SCROLL_ENTRIES);

  return {
    lastActivePath: normalizedPath,
    entries: Object.fromEntries(sortedEntries),
  };
}

export function shouldRestoreArticleScroll(params: {
  snapshot: ArticleScrollSnapshot | null | undefined;
  currentPath: string;
  hash: string;
  isInitialClientLoad: boolean;
  navigationType: NavigationKind;
  lastActivePath: string | null;
  nowMs?: number;
}): boolean {
  if (!params.isInitialClientLoad) {
    return false;
  }

  if (params.hash.trim() !== '') {
    return false;
  }

  if (!params.snapshot || params.snapshot.scrollY < SCROLL_RESTORE_MIN_Y) {
    return false;
  }

  const nowMs = params.nowMs ?? Date.now();
  if (nowMs - params.snapshot.savedAt > SCROLL_RESTORE_MAX_AGE_MS) {
    return false;
  }

  const currentNormalized = normalizeScrollPath(params.currentPath);
  if (normalizeScrollPath(params.snapshot.path) !== currentNormalized) {
    return false;
  }

  if (params.navigationType === 'reload' || params.navigationType === 'back_forward') {
    return true;
  }

  return (
    params.lastActivePath !== null &&
    normalizeScrollPath(params.lastActivePath) === currentNormalized
  );
}

export function resolveTargetScrollY(params: {
  snapshot: ArticleScrollSnapshot;
  currentDocHeight: number;
  currentViewportHeight: number;
  currentViewportWidth: number;
}): number {
  const maxScrollable = Math.max(0, params.currentDocHeight - params.currentViewportHeight);
  if (maxScrollable <= 0) {
    return 0;
  }

  const widthDelta = Math.abs(params.currentViewportWidth - params.snapshot.viewportWidth);
  const heightDelta = Math.abs(params.currentDocHeight - params.snapshot.docHeight);

  if (widthDelta <= 24 && heightDelta <= 120) {
    return Math.min(maxScrollable, Math.round(params.snapshot.scrollY));
  }

  return Math.min(maxScrollable, Math.round(params.snapshot.scrollRatio * maxScrollable));
}
