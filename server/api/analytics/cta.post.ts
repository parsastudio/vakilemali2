import { TrackCtaInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  return handlePostAttributedAnalyticsEvent(event, TrackCtaInputSchema, {
    buildDedupKey: (data, _tehranToday, fingerprint) =>
      `analytics:cta:${data.channel}:${data.placement}:${data.postId ?? data.pageKey}:${fingerprint}`,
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
      }),
  });
});
