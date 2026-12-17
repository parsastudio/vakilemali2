import {
  classifySourceChannel,
  detectDeviceType,
  resolvePublicPageKey,
} from '~/core/analyticsUtils';
import type {
  AnalyticsDevice,
  AnalyticsSource,
  CtaChannel,
  CtaIntentAction,
  CtaPlacement,
  PageKey,
} from '~/domain/analytics';

interface SessionAttribution {
  sourceChannel: AnalyticsSource;
  lastPostId: number | null;
}

const SESSION_STORAGE_KEY = 'vakilemali_session_attr';
const VIEW_CONFIRM_DELAY_MS = 3000;
const MAX_ENGAGED_SECONDS = 600;
const ACTIVE_IDLE_WINDOW_MS = 30000;

function readSessionAttribution(): SessionAttribution | null {
  if (!import.meta.client) return null;
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SessionAttribution>;
    if (!parsed || typeof parsed.sourceChannel !== 'string') return null;
    return {
      sourceChannel: parsed.sourceChannel as AnalyticsSource,
      lastPostId: typeof parsed.lastPostId === 'number' ? parsed.lastPostId : null,
    };
  } catch {
    return null;
  }
}

function writeSessionAttribution(value: SessionAttribution): void {
  if (!import.meta.client) return;
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function sendBeaconOrFetch(url: string, payload: Record<string, unknown>): void {
  if (!import.meta.client) return;
  const serialized = JSON.stringify(payload);
  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const blob = new Blob([serialized], { type: 'application/json' });
    const queued = navigator.sendBeacon(url, blob);
    if (queued) return;
  }
  $fetch(url, {
    method: 'POST',
    body: payload,
  }).catch(() => undefined);
}

export function useAnalytics() {
  const route = useRoute();
  const activeArticle = useState<{ path: string; postId: number } | null>(
    'analytics-active-article',
    () => null,
  );
  const trackedIntentsSession = useState<string[]>('analytics-tracked-intents', () => []);

  function ensureSessionAttribution(): SessionAttribution {
    const existing = readSessionAttribution();
    if (existing) return existing;

    const searchParams = new URLSearchParams(window.location.search);
    const utmSource =
      searchParams.get('utm_source') || (searchParams.has('gclid') ? 'google' : null);
    const sourceChannel = classifySourceChannel(
      document.referrer,
      utmSource,
      window.location.hostname,
    );

    const created: SessionAttribution = {
      sourceChannel,
      lastPostId: null,
    };
    writeSessionAttribution(created);
    return created;
  }

  function currentDeviceType(): AnalyticsDevice {
    if (!import.meta.client) return 'desktop';
    return detectDeviceType(navigator.userAgent);
  }

  function setActiveArticle(path: string, postId: number | null): void {
    if (postId === null) {
      if (activeArticle.value?.path === path) {
        activeArticle.value = null;
      }
      return;
    }

    activeArticle.value = { path, postId };
    if (import.meta.client) {
      const attr = ensureSessionAttribution();
      writeSessionAttribution({
        sourceChannel: attr.sourceChannel,
        lastPostId: postId,
      });
    }
  }

  function getAttributionForInquiry(): {
    sourcePostId: number | null;
    sourceChannel: AnalyticsSource | null;
  } {
    if (!import.meta.client) {
      return { sourcePostId: null, sourceChannel: null };
    }
    const attr = ensureSessionAttribution();
    return {
      sourcePostId: attr.lastPostId,
      sourceChannel: attr.sourceChannel,
    };
  }

  function resolveCtaContext() {
    const pageKey: PageKey = resolvePublicPageKey(route.path) ?? 'home';
    const currentPostId =
      pageKey === 'post' && activeArticle.value?.path === route.path
        ? activeArticle.value.postId
        : null;
    const attr = ensureSessionAttribution();

    return {
      pageKey,
      currentPostId,
      attributedPostId: currentPostId ?? attr.lastPostId,
      sourceChannel: attr.sourceChannel,
      deviceType: currentDeviceType(),
    };
  }

  function trackCta(channel: CtaChannel, placement: CtaPlacement): void {
    if (!import.meta.client) return;
    const ctx = resolveCtaContext();

    sendBeaconOrFetch('/api/analytics/cta', {
      channel,
      placement,
      pageKey: ctx.pageKey,
      postId: ctx.currentPostId,
      attributedPostId: ctx.attributedPostId,
      sourceChannel: ctx.sourceChannel,
      deviceType: ctx.deviceType,
    });
  }

  function trackCtaIntent(action: CtaIntentAction, placement: CtaPlacement): void {
    if (!import.meta.client) return;
    const ctx = resolveCtaContext();
    const sessionDedupKey = `${ctx.pageKey}:${ctx.currentPostId ?? route.path}:${action}:${placement}`;
    if (trackedIntentsSession.value.includes(sessionDedupKey)) {
      return;
    }

    trackedIntentsSession.value = [...trackedIntentsSession.value.slice(-79), sessionDedupKey];

    sendBeaconOrFetch('/api/analytics/intent', {
      action,
      placement,
      pageKey: ctx.pageKey,
      postId: ctx.currentPostId,
      attributedPostId: ctx.attributedPostId,
      sourceChannel: ctx.sourceChannel,
      deviceType: ctx.deviceType,
    });
  }

  function startPageTracking(): void {
    let viewTimer: ReturnType<typeof setTimeout> | null = null;
    let engageTicker: ReturnType<typeof setInterval> | null = null;

    let trackedSessionKey = '';
    let trackedPostId: number | null = null;
    let viewConfirmed = false;
    let engageDispatched = false;
    let engagedSeconds = 0;
    let maxScrollPercent = 0;
    let lastInteractionAt = 0;

    const clearTimers = (): void => {
      if (viewTimer) {
        clearTimeout(viewTimer);
        viewTimer = null;
      }
      if (engageTicker) {
        clearInterval(engageTicker);
        engageTicker = null;
      }
    };

    const flushEngagement = (): void => {
      if (!viewConfirmed || engageDispatched || trackedPostId === null) return;
      if (engagedSeconds < 5 && maxScrollPercent < 25) return;

      engageDispatched = true;
      sendBeaconOrFetch('/api/analytics/engage', {
        postId: trackedPostId,
        engagedSeconds: Math.min(MAX_ENGAGED_SECONDS, Math.max(1, engagedSeconds)),
        scrollDepthPercent: Math.min(100, Math.max(0, Math.round(maxScrollPercent))),
      });
    };

    const updateScrollDepth = (): void => {
      lastInteractionAt = Date.now();
      const doc = document.documentElement;
      const totalScrollable = doc.scrollHeight - window.innerHeight;
      if (totalScrollable <= 0) {
        maxScrollPercent = 100;
        return;
      }
      const pct = Math.min(100, Math.max(0, (window.scrollY / totalScrollable) * 100));
      if (pct > maxScrollPercent) {
        maxScrollPercent = pct;
      }
    };

    const markInteraction = (): void => {
      lastInteractionAt = Date.now();
    };

    const stopCurrentTracking = (): void => {
      flushEngagement();
      clearTimers();
      trackedSessionKey = '';
      trackedPostId = null;
    };

    const scheduleForCurrentRoute = (): void => {
      const pageKey = resolvePublicPageKey(route.path);
      if (!pageKey) {
        stopCurrentTracking();
        return;
      }

      const matchingPostId =
        pageKey === 'post'
          ? activeArticle.value?.path === route.path
            ? activeArticle.value.postId
            : null
          : null;

      if (pageKey === 'post' && matchingPostId === null) {
        stopCurrentTracking();
        return;
      }

      const nextKey = `${pageKey}:${route.path}:${matchingPostId ?? ''}`;
      if (nextKey === trackedSessionKey) {
        return;
      }

      flushEngagement();
      clearTimers();

      trackedSessionKey = nextKey;
      trackedPostId = matchingPostId;
      viewConfirmed = false;
      engageDispatched = false;
      engagedSeconds = 0;
      maxScrollPercent = 0;
      lastInteractionAt = Date.now();

      const attr = ensureSessionAttribution();

      const attemptConfirmView = (): void => {
        if (viewConfirmed) return;
        if (document.visibilityState !== 'visible') {
          viewTimer = setTimeout(attemptConfirmView, 1000);
          return;
        }
        viewConfirmed = true;
        $fetch('/api/analytics/view', {
          method: 'POST',
          body: {
            pageKey,
            postId: matchingPostId,
            sourceChannel: attr.sourceChannel,
            deviceType: currentDeviceType(),
          },
        }).catch(() => undefined);
      };

      viewTimer = setTimeout(attemptConfirmView, VIEW_CONFIRM_DELAY_MS);

      if (matchingPostId !== null) {
        engageTicker = setInterval(() => {
          if (
            document.visibilityState === 'visible' &&
            Date.now() - lastInteractionAt <= ACTIVE_IDLE_WINDOW_MS &&
            engagedSeconds < MAX_ENGAGED_SECONDS
          ) {
            engagedSeconds += 1;
          }
        }, 1000);
      }
    };

    const handleVisibilityChange = (): void => {
      if (document.visibilityState === 'hidden') {
        flushEngagement();
      } else {
        lastInteractionAt = Date.now();
      }
    };

    onMounted(() => {
      ensureSessionAttribution();
      scheduleForCurrentRoute();
      window.addEventListener('scroll', updateScrollDepth, { passive: true });
      window.addEventListener('pointerdown', markInteraction, { passive: true });
      window.addEventListener('keydown', markInteraction, { passive: true });
      window.addEventListener('pagehide', flushEngagement);
      document.addEventListener('visibilitychange', handleVisibilityChange);
    });

    watch(
      [() => route.path, () => activeArticle.value],
      () => {
        if (import.meta.client) {
          scheduleForCurrentRoute();
        }
      },
      { flush: 'post' },
    );

    onBeforeUnmount(() => {
      flushEngagement();
      clearTimers();
      window.removeEventListener('scroll', updateScrollDepth);
      window.removeEventListener('pointerdown', markInteraction);
      window.removeEventListener('keydown', markInteraction);
      window.removeEventListener('pagehide', flushEngagement);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    });
  }

  return {
    setActiveArticle,
    getAttributionForInquiry,
    trackCta,
    trackCtaIntent,
    startPageTracking,
  };
}
