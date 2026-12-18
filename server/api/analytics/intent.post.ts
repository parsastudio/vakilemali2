import { TrackCtaIntentInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  return handlePostAttributedAnalyticsEvent(event, TrackCtaIntentInputSchema, {
    rateLimit: { scope: 'analytics-intent-ip', maxAttempts: 40, windowSeconds: 60 },
    buildDedupKey: (data, tehranToday, actorKey) =>
      `analytics:cta-intent:${tehranToday}:${data.action}:${data.placement}:${data.postId ?? data.pageKey}:${actorKey}`,
    ttlSeconds: 86400,
    record: (data, { eventDate, validPostId, validAttributedId }) =>
      recordCtaIntent({
        eventDate,
        action: data.action,
        placement: data.placement,
        pageKey: data.pageKey,
        postId: validPostId,
        attributedPostId: validAttributedId,
        sourceChannel: data.sourceChannel,
        deviceType: data.deviceType,
        sessionId: data.sessionId,
        ctaVariant: data.ctaVariant,
      }),
  });
});
