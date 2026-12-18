import { TrackCtaInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  return handlePostAttributedAnalyticsEvent(event, TrackCtaInputSchema, {
    rateLimit: { scope: 'analytics-cta-ip', maxAttempts: 30, windowSeconds: 60 },
    buildDedupKey: (data, _tehranToday, actorKey) =>
      `analytics:cta:${data.channel}:${data.placement}:${data.postId ?? data.pageKey}:${actorKey}`,
    ttlSeconds: 60,
    record: (data, { eventDate, validPostId, validAttributedId }) =>
      recordCtaConversion({
        eventDate,
        channel: data.channel,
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
