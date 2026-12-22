import { describe, expect, it } from 'vitest';
import {
  calculateArticleScrollPercent,
  classifySourceChannel,
  detectDeviceType,
  isQualifyingEngagedRead,
  resolveCtaVariant,
  resolvePublicPageKey,
} from '~/core/analyticsUtils';
import { isKnownBotUserAgent } from '#server/utils/analytics';
import { formatDurationSecondsFa, mergeDailyTrafficTrends } from '~/core/statsUtils';
import {
  TrackCtaInputSchema,
  TrackCtaIntentInputSchema,
  TrackEngageInputSchema,
  TrackViewInputSchema,
} from '~/domain/analytics';

describe('core/analyticsUtils', () => {
  it('classifies search engines, social apps, referrals, and direct traffic accurately', () => {
    expect(classifySourceChannel('https://www.google.com/search?q=check', null, 'vakilemali.com')).toBe('google');
    expect(classifySourceChannel('https://eitaa.com/vakilemali', null, 'vakilemali.com')).toBe('social');
    expect(classifySourceChannel('https://t.me/channel', null, 'vakilemali.com')).toBe('social');
    expect(classifySourceChannel('https://vakilemali.com/articles', null, 'vakilemali.com')).toBe('direct');
    expect(classifySourceChannel('https://example.org/news', null, 'vakilemali.com')).toBe('referral');
    expect(classifySourceChannel('', 'eitaa', 'vakilemali.com')).toBe('social');
    expect(classifySourceChannel('', null, 'vakilemali.com')).toBe('direct');
  });

  it('detects mobile vs desktop and filters crawlers/headless/CLI bots', () => {
    expect(detectDeviceType('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe('mobile');
    expect(detectDeviceType('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36')).toBe('desktop');

    expect(isKnownBotUserAgent('')).toBe(true);
    expect(isKnownBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    expect(isKnownBotUserAgent('Mozilla/5.0 HeadlessChrome/125.0.0.0')).toBe(true);
    expect(isKnownBotUserAgent('curl/8.5.0')).toBe(true);
    expect(isKnownBotUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0')).toBe(false);
  });

  it('resolves canonical public page keys and rejects admin/api/shortlink routes', () => {
    expect(resolvePublicPageKey('/')).toBe('home');
    expect(resolvePublicPageKey('/articles')).toBe('articles');
    expect(resolvePublicPageKey('/about-us')).toBe('about-us');
    expect(resolvePublicPageKey('/contact')).toBe('contact');
    expect(resolvePublicPageKey('/tools')).toBe('tools');
    expect(resolvePublicPageKey('/tools/inheritance')).toBe('tools');
    expect(resolvePublicPageKey('/tools/a/b')).toBeNull();
    expect(resolvePublicPageKey('/%DA%86%DA%A9-%D8%A8%D8%B1%DA%AF%D8%B4%D8%AA%DB%8C')).toBe('post');

    expect(resolvePublicPageKey('/admin/statistics')).toBeNull();
    expect(resolvePublicPageKey('/login')).toBeNull();
    expect(resolvePublicPageKey('/p/123')).toBeNull();
    expect(resolvePublicPageKey('/a/b/c')).toBeNull();
  });

  it('evaluates qualifying engaged reads, article scroll percent, and CTA variants', () => {
    expect(isQualifyingEngagedRead(20, 10)).toBe(true);
    expect(isQualifyingEngagedRead(8, 60)).toBe(true);
    expect(isQualifyingEngagedRead(5, 10)).toBe(false);

    expect(calculateArticleScrollPercent(200, 1000, 200)).toBe(0);
    expect(calculateArticleScrollPercent(200, 1000, 700)).toBe(50);
    expect(calculateArticleScrollPercent(200, 1000, 1600)).toBe(100);
    expect(calculateArticleScrollPercent(200, 0, 700)).toBe(0);

    expect(resolveCtaVariant('auto', null)).toBe('auto');
    expect(resolveCtaVariant('early_stage', null)).toBe('early_stage');
    expect(resolveCtaVariant('auto', { hook: 'تیتر اختصاصی' })).toBe('custom');
    expect(resolveCtaVariant('general', { hook: '   ' })).toBe('general');

    const merged = mergeDailyTrafficTrends(
      [
        {
          viewDate: '2026-03-21',
          views: 10,
          engagedReads: 4,
          totalEngagedSeconds: 260,
          intents: 3,
          conversions: 2,
        },
        { viewDate: '2026-03-22', views: 5, engagedReads: 0, totalEngagedSeconds: 0 },
      ],
      [{ viewDate: '2026-03-21', views: 4 }],
    );
    expect(merged).toHaveLength(2);
    expect(merged[0]).toMatchObject({
      views: 14,
      engagedReads: 4,
      avgEngagedSeconds: 65,
      intents: 3,
      conversions: 2,
    });
    expect(merged[1]).toMatchObject({
      views: 5,
      engagedReads: 0,
      avgEngagedSeconds: 0,
      intents: 0,
      conversions: 0,
    });

    const zeroFilled = mergeDailyTrafficTrends(
      [{ viewDate: '2026-03-21', views: 8, engagedReads: 2, totalEngagedSeconds: 80 }],
      [],
      { startDateKey: '2026-03-21', endDateKey: '2026-03-23' },
    );
    expect(zeroFilled).toHaveLength(3);
    expect(zeroFilled[0]).toMatchObject({ dateKey: '2026-03-21', views: 8, avgEngagedSeconds: 40 });
    expect(zeroFilled[1]).toMatchObject({ dateKey: '2026-03-22', views: 0, avgEngagedSeconds: 0 });
    expect(zeroFilled[2]).toMatchObject({ dateKey: '2026-03-23', views: 0, avgEngagedSeconds: 0 });

    expect(formatDurationSecondsFa(125)).toBe('۲ دقیقه و ۵ ثانیه');
  });
});

describe('domain/analytics validation', () => {
  it('enforces consistency between pageKey and postId', () => {
    expect(
      TrackViewInputSchema.safeParse({
        pageKey: 'home',
        postId: null,
        sourceChannel: 'google',
        deviceType: 'mobile',
      }).success,
    ).toBe(true);

    expect(
      TrackViewInputSchema.safeParse({
        pageKey: 'post',
        postId: null,
      }).success,
    ).toBe(false);

    expect(
      TrackEngageInputSchema.safeParse({
        postId: 12,
        engagedSeconds: 45,
        scrollDepthPercent: 80,
        article50Reached: true,
        inlineImpression: true,
        bottomImpression: false,
        sessionId: 'sess_12345678',
      }).success,
    ).toBe(true);

    expect(
      TrackEngageInputSchema.safeParse({
        postId: 12,
        engagedSeconds: 0,
        inlineImpression: true,
      }).success,
    ).toBe(true);

    expect(
      TrackEngageInputSchema.safeParse({
        postId: 12,
      }).success,
    ).toBe(false);

    const parsedCta = TrackCtaInputSchema.parse({
      channel: 'eitaa',
      placement: 'floating_cta',
      pageKey: 'post',
      postId: 12,
      attributedPostId: 12,
      sessionId: 'sess_abc12345',
      ctaVariant: 'custom',
    });
    expect(parsedCta.sessionId).toBe('sess_abc12345');
    expect(parsedCta.ctaVariant).toBe('custom');

    expect(
      TrackCtaIntentInputSchema.safeParse({
        action: 'modal_open',
        placement: 'header',
        pageKey: 'post',
        postId: 12,
        attributedPostId: 12,
      }).success,
    ).toBe(true);

    expect(
      TrackCtaIntentInputSchema.safeParse({
        action: 'contact_link_click',
        placement: 'header',
        pageKey: 'post',
        postId: 12,
      }).success,
    ).toBe(true);

    expect(
      TrackCtaIntentInputSchema.safeParse({
        action: 'form_start',
        placement: 'article_cta',
        pageKey: 'post',
        postId: 12,
      }).success,
    ).toBe(true);

    expect(
      TrackCtaIntentInputSchema.safeParse({
        action: 'phone_reveal',
        placement: 'article_sidebar',
        pageKey: 'post',
        postId: 12,
      }).success,
    ).toBe(true);

    expect(
      TrackCtaIntentInputSchema.safeParse({
        action: 'invalid_action',
        placement: 'header',
        pageKey: 'home',
      }).success,
    ).toBe(false);
  });
});
