import { TrackCtaIntentInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  return handlePostAttributedAnalyticsEvent(event, TrackCtaIntentInputSchema, {
    buildDedupKey: (data, tehranToday, fingerprint) =>
      `analytics:cta-intent:${tehranToday}:${data.action}:${data.placement}:${data.postId ?? data.pageKey}:${fingerprint}`,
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
      }),
  });
});
