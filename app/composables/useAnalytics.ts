import {
  calculateArticleScrollPercent,
  classifySourceChannel,
  detectDeviceType,
  isQualifyingEngagedRead,
  resolvePublicPageKey,
} from '~/core/analyticsUtils';
import type {
  AnalyticsDevice,
  AnalyticsSource,
  CtaChannel,
  CtaIntentAction,
  CtaPlacement,
  CtaVariant,
  PageKey,
} from '~/domain/analytics';

interface SessionAttribution {
  sessionId: string;
  sourceChannel: AnalyticsSource;
  lastPostId: number | null;
}

interface ArticleTrackElements {
  path: string;
  articleEl: HTMLElement | null;
  inlineCtaEl: HTMLElement | null;
  bottomCtaEl: HTMLElement | null;
}

const SESSION_STORAGE_KEY = 'vakilemali_session_attr';
const VIEW_CONFIRM_DELAY_MS = 3000;
const MAX_ENGAGED_SECONDS = 600;
const ACTIVE_IDLE_WINDOW_MS = 30000;

const articleElementsRef = shallowRef<ArticleTrackElements | null>(null);

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`.slice(0, 16);
}

function readSessionAttribution(): SessionAttribution | null {
  if (!import.meta.client) return null;
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SessionAttribution>;
    if (!parsed || typeof parsed.sourceChannel !== 'string') return null;
    const sessionId =
      typeof parsed.sessionId === 'string' && parsed.sessionId.length >= 8
        ? parsed.sessionId
        : generateSessionId();
    return {
      sessionId,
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
  const { isAuthenticated } = useAuth();
  const activeArticle = useState<{
    path: string;
    postId: number;
    ctaVariant: CtaVariant;
  } | null>('analytics-active-article', () => null);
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
      sessionId: generateSessionId(),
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

  function setActiveArticle(
    path: string,
    postId: number | null,
    ctaVariant: CtaVariant = 'auto',
  ): void {
    if (postId === null) {
      if (activeArticle.value?.path === path) {
        activeArticle.value = null;
      }
      return;
    }

    activeArticle.value = { path, postId, ctaVariant };
    if (import.meta.client) {
      const attr = ensureSessionAttribution();
      writeSessionAttribution({
        sessionId: attr.sessionId,
        sourceChannel: attr.sourceChannel,
        lastPostId: postId,
      });
    }
  }

  function setArticleTrackElements(elements: ArticleTrackElements): void {
    if (
      elements.articleEl === null &&
      elements.inlineCtaEl === null &&
      elements.bottomCtaEl === null
    ) {
      if (articleElementsRef.value?.path === elements.path) {
        articleElementsRef.value = null;
      }
      return;
    }
    articleElementsRef.value = elements;
  }

  function getAttributionForInquiry(): {
    sourcePostId: number | null;
    sourceChannel: AnalyticsSource | null;
    sessionId: string | null;
  } {
    if (!import.meta.client) {
      return { sourcePostId: null, sourceChannel: null, sessionId: null };
    }
    const attr = ensureSessionAttribution();
    return {
      sourcePostId: attr.lastPostId,
      sourceChannel: attr.sourceChannel,
      sessionId: attr.sessionId,
    };
  }

  function resolveCtaContext() {
    const pageKey: PageKey = resolvePublicPageKey(route.path) ?? 'home';
    const isCurrentPost = pageKey === 'post' && activeArticle.value?.path === route.path;
    const currentPostId = isCurrentPost ? activeArticle.value!.postId : null;
    const ctaVariant = isCurrentPost ? activeArticle.value!.ctaVariant : null;
    const attr = ensureSessionAttribution();

    return {
      pageKey,
      currentPostId,
      attributedPostId: currentPostId ?? attr.lastPostId,
      sourceChannel: attr.sourceChannel,
      deviceType: currentDeviceType(),
      sessionId: attr.sessionId,
      ctaVariant,
    };
  }

  function trackCta(channel: CtaChannel, placement: CtaPlacement): void {
    if (!import.meta.client || isAuthenticated.value) return;
    const ctx = resolveCtaContext();

    sendBeaconOrFetch('/api/analytics/cta', {
      channel,
      placement,
      pageKey: ctx.pageKey,
      postId: ctx.currentPostId,
      attributedPostId: ctx.attributedPostId,
      sourceChannel: ctx.sourceChannel,
      deviceType: ctx.deviceType,
      sessionId: ctx.sessionId,
      ctaVariant: ctx.ctaVariant,
    });
  }

  function trackCtaIntent(action: CtaIntentAction, placement: CtaPlacement): void {
    if (!import.meta.client || isAuthenticated.value) return;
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
      sessionId: ctx.sessionId,
      ctaVariant: ctx.ctaVariant,
    });
  }

  function startPageTracking(): void {
    let viewTimer: ReturnType<typeof setTimeout> | null = null;
    let engageTicker: ReturnType<typeof setInterval> | null = null;
    let ctaObserver: IntersectionObserver | null = null;

    let trackedSessionKey = '';
    let trackedPostId: number | null = null;
    let viewConfirmed = false;
    let totalActiveSeconds = 0;
    let flushedSeconds = 0;
    let maxArticleScrollPercent = 0;
    let hasScrolledOnce = false;
    let inlineImpressionSeen = false;
    let bottomImpressionSeen = false;
    let sentArticle50 = false;
    let sentInlineImp = false;
    let sentBottomImp = false;
    let lastInteractionAt = 0;

    const clearObserver = (): void => {
      if (ctaObserver) {
        ctaObserver.disconnect();
        ctaObserver = null;
      }
    };

    const clearTimers = (): void => {
      if (viewTimer) {
        clearTimeout(viewTimer);
        viewTimer = null;
      }
      if (engageTicker) {
        clearInterval(engageTicker);
        engageTicker = null;
      }
      clearObserver();
    };

    const bindCtaImpressionsObserver = (): void => {
      clearObserver();
      if (
        trackedPostId === null ||
        typeof IntersectionObserver === 'undefined' ||
        articleElementsRef.value?.path !== route.path
      ) {
        return;
      }

      const { inlineCtaEl, bottomCtaEl } = articleElementsRef.value;
      const targets = [
        !inlineImpressionSeen ? inlineCtaEl : null,
        !bottomImpressionSeen ? bottomCtaEl : null,
      ].filter((el): el is HTMLElement => el !== null);

      if (targets.length === 0) return;

      ctaObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            if (inlineCtaEl && entry.target === inlineCtaEl) {
              inlineImpressionSeen = true;
              ctaObserver?.unobserve(inlineCtaEl);
            }
            if (bottomCtaEl && entry.target === bottomCtaEl) {
              bottomImpressionSeen = true;
              ctaObserver?.unobserve(bottomCtaEl);
            }
          }
        },
        { threshold: 0.25 },
      );

      for (const target of targets) {
        ctaObserver.observe(target);
      }
    };

    const updateArticleScrollDepth = (): void => {
      const elements =
        articleElementsRef.value?.path === route.path ? articleElementsRef.value : null;
      const articleEl = elements?.articleEl;
      let pct: number;

      if (articleEl) {
        const rect = articleEl.getBoundingClientRect();
        pct = calculateArticleScrollPercent(
          rect.top + window.scrollY,
          rect.height,
          window.scrollY + window.innerHeight,
        );
      } else {
        const doc = document.documentElement;
        const totalScrollable = doc.scrollHeight - window.innerHeight;
        pct =
          totalScrollable <= 0
            ? 100
            : Math.min(100, Math.max(0, Math.round((window.scrollY / totalScrollable) * 100)));
      }

      if (pct > maxArticleScrollPercent) {
        maxArticleScrollPercent = pct;
      }
    };

    const handleScroll = (): void => {
      lastInteractionAt = Date.now();
      hasScrolledOnce = true;
      if (trackedPostId !== null) {
        updateArticleScrollDepth();
      }
    };

    const markInteraction = (): void => {
      lastInteractionAt = Date.now();
    };

    const flushEngagement = (): void => {
      if (!viewConfirmed || trackedPostId === null) return;

      if (articleElementsRef.value?.path === route.path) {
        updateArticleScrollDepth();
      }

      const isQualified = isQualifyingEngagedRead(totalActiveSeconds, maxArticleScrollPercent);
      const deltaSeconds = isQualified
        ? Math.min(MAX_ENGAGED_SECONDS, Math.max(0, totalActiveSeconds - flushedSeconds))
        : 0;
      const sendArticle50 = maxArticleScrollPercent >= 50 && !sentArticle50;
      const sendInlineImp = inlineImpressionSeen && !sentInlineImp;
      const sendBottomImp = bottomImpressionSeen && !sentBottomImp;

      if (deltaSeconds === 0 && !sendArticle50 && !sendInlineImp && !sendBottomImp) {
        return;
      }

      flushedSeconds += deltaSeconds;
      if (sendArticle50) sentArticle50 = true;
      if (sendInlineImp) sentInlineImp = true;
      if (sendBottomImp) sentBottomImp = true;

      const attr = ensureSessionAttribution();
      sendBeaconOrFetch('/api/analytics/engage', {
        postId: trackedPostId,
        engagedSeconds: deltaSeconds,
        scrollDepthPercent: Math.min(100, Math.max(0, Math.round(maxArticleScrollPercent))),
        article50Reached: sendArticle50,
        inlineImpression: sendInlineImp,
        bottomImpression: sendBottomImp,
        sessionId: attr.sessionId,
      });
    };

    const stopCurrentTracking = (): void => {
      flushEngagement();
      clearTimers();
      trackedSessionKey = '';
      trackedPostId = null;
    };

    const scheduleForCurrentRoute = (): void => {
      if (isAuthenticated.value) {
        stopCurrentTracking();
        return;
      }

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
        bindCtaImpressionsObserver();
        return;
      }

      flushEngagement();
      clearTimers();

      trackedSessionKey = nextKey;
      trackedPostId = matchingPostId;
      viewConfirmed = false;
      totalActiveSeconds = 0;
      flushedSeconds = 0;
      maxArticleScrollPercent = 0;
      hasScrolledOnce = false;
      inlineImpressionSeen = false;
      bottomImpressionSeen = false;
      sentArticle50 = false;
      sentInlineImp = false;
      sentBottomImp = false;
      lastInteractionAt = Date.now();

      const attr = ensureSessionAttribution();

      const attemptConfirmView = (): void => {
        if (viewConfirmed) return;
        if (document.visibilityState !== 'visible') {
          viewTimer = setTimeout(attemptConfirmView, 1000);
          return;
        }
        viewConfirmed = true;
        if (trackedPostId !== null && articleElementsRef.value?.path === route.path) {
          updateArticleScrollDepth();
        }
        $fetch('/api/analytics/view', {
          method: 'POST',
          body: {
            pageKey,
            postId: matchingPostId,
            sourceChannel: attr.sourceChannel,
            deviceType: currentDeviceType(),
            sessionId: attr.sessionId,
          },
        }).catch(() => undefined);
      };

      viewTimer = setTimeout(attemptConfirmView, VIEW_CONFIRM_DELAY_MS);

      if (matchingPostId !== null) {
        bindCtaImpressionsObserver();
        engageTicker = setInterval(() => {
          if (
            document.visibilityState === 'visible' &&
            Date.now() - lastInteractionAt <= ACTIVE_IDLE_WINDOW_MS &&
            totalActiveSeconds < MAX_ENGAGED_SECONDS
          ) {
            totalActiveSeconds += 1;
            if (totalActiveSeconds >= 10 && !hasScrolledOnce) {
              updateArticleScrollDepth();
            }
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
      window.addEventListener('scroll', handleScroll, { passive: true });
      window.addEventListener('pointerdown', markInteraction, { passive: true });
      window.addEventListener('keydown', markInteraction, { passive: true });
      window.addEventListener('pagehide', flushEngagement);
      document.addEventListener('visibilitychange', handleVisibilityChange);
    });

    watch(
      [() => route.path, () => activeArticle.value, articleElementsRef, isAuthenticated],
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
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointerdown', markInteraction);
      window.removeEventListener('keydown', markInteraction);
      window.removeEventListener('pagehide', flushEngagement);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    });
  }

  return {
    setActiveArticle,
    setArticleTrackElements,
    getAttributionForInquiry,
    trackCta,
    trackCtaIntent,
    startPageTracking,
  };
}
