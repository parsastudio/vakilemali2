import { getTehranDateKey } from '~/core/date';
import { TrackCtaIntentInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  const prepared = await preparePublicAnalyticsPayload(event, TrackCtaIntentInputSchema);
  if (!prepared.ok) {
    return prepared.response;
  }

  const data = prepared.data;
  const tehranToday = getTehranDateKey(new Date());
  const fingerprint = buildViewerFingerprint(event);
  const dedupKey = `analytics:cta-intent:${tehranToday}:${data.action}:${data.placement}:${data.postId ?? data.pageKey}:${fingerprint}`;
  const isDuplicate = await checkAndMarkServerDedup(dedupKey, 86400);
  if (isDuplicate) {
    return { recorded: false };
  }

  const { validPostId, validAttributedId } = await resolveValidAnalyticsPostIds(
    data.postId,
    data.attributedPostId,
  );

  await recordCtaIntent({
    eventDate: tehranToday,
    action: data.action,
    placement: data.placement,
    pageKey: data.pageKey,
    postId: validPostId,
    attributedPostId: validAttributedId,
    sourceChannel: data.sourceChannel,
    deviceType: data.deviceType,
  });

  return { recorded: true };
});
