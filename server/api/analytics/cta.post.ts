import { eq } from 'drizzle-orm';
import { isKnownBotUserAgent } from '~/core/analyticsUtils';
import { getTehranDateKey } from '~/core/date';
import { AnalyticsActionResultDtoSchema, TrackCtaInputSchema } from '~/domain/analytics';

export default defineEventHandler(async (event) => {
  const session = await getAdminSession(event);
  if (session.authenticated) {
    return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'admin' });
  }

  const userAgent = getHeader(event, 'user-agent') || '';
  if (isKnownBotUserAgent(userAgent)) {
    return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'bot' });
  }

  const rawBody = await parseAnalyticsBody(event);
  const parsed = TrackCtaInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'invalid_payload' });
  }

  const data = parsed.data;
  const fingerprint = buildViewerFingerprint(event);
  const dedupKey = `analytics:cta:${data.channel}:${data.placement}:${data.postId ?? data.pageKey}:${fingerprint}`;
  const isDuplicate = await checkAndMarkServerDedup(dedupKey, 60);
  if (isDuplicate) {
    return AnalyticsActionResultDtoSchema.parse({ recorded: false, reason: 'duplicate' });
  }

  const db = getDb();
  let validPostId: number | null = null;
  let validAttributedId: number | null = null;

  if (data.postId !== null) {
    const [found] = await db
      .select({ id: schema.posts.id })
      .from(schema.posts)
      .where(eq(schema.posts.id, data.postId))
      .limit(1);
    validPostId = found?.id ?? null;
  }

  if (data.attributedPostId !== null) {
    if (data.attributedPostId === validPostId) {
      validAttributedId = validPostId;
    } else {
      const [foundAttr] = await db
        .select({ id: schema.posts.id })
        .from(schema.posts)
        .where(eq(schema.posts.id, data.attributedPostId))
        .limit(1);
      validAttributedId = foundAttr?.id ?? null;
    }
  }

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

  return AnalyticsActionResultDtoSchema.parse({ recorded: true, reason: 'counted' });
});
