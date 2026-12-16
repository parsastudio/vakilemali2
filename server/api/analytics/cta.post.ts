import { getTehranDateKey } from '~/core/date';
import { TrackCtaInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  const prepared = await preparePublicAnalyticsPayload(event, TrackCtaInputSchema);
  if (!prepared.ok) {
    return prepared.response;
  }

  const data = prepared.data;
  const fingerprint = buildViewerFingerprint(event);
  const dedupKey = `analytics:cta:${data.channel}:${data.placement}:${data.postId ?? data.pageKey}:${fingerprint}`;
  const isDuplicate = await checkAndMarkServerDedup(dedupKey, 60);
  if (isDuplicate) {
    return { recorded: false };
  }

  const { validPostId, validAttributedId } = await resolveValidAnalyticsPostIds(
    data.postId,
    data.attributedPostId,
  );

  await recordCtaConversion({
    eventDate: getTehranDateKey(new Date()),
    channel: data.channel,
    placement: data.placement,
    pageKey: data.pageKey,
    postId: validPostId,
    attributedPostId: validAttributedId,
    sourceChannel: data.sourceChannel,
    deviceType: data.deviceType,
  });

  return { recorded: true };
});
