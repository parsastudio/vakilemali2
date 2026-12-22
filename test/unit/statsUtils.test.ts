import { describe, expect, it } from 'vitest';
import {
  aggregateJalaliContentTrend,
  buildDailyTrafficAndConversionTrend,
  buildStaticPageBreakdown,
  calculateCompletedPeriodDeltaPercent,
  calculateDeltaPercent,
  calculateRatePercent,
  computePlacementFunnelStats,
  formatShortJalaliDayMonth,
  mergeDailyTrafficTrends,
  resolveStatsDateRange,
  shiftTehranDateKey,
  summarizeMonthlyTrafficBreakdowns,
} from '~/core/statsUtils';
import {
  AdminBadgesDtoSchema,
  DashboardOverviewDtoSchema,
  FunnelStatsDtoSchema,
} from '~/domain/stats';

describe('core/statsUtils', () => {
  it('shifts Tehran date keys cleanly across month and year boundaries', () => {
    expect(shiftTehranDateKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftTehranDateKey('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('resolves predefined and custom Jalali date ranges accurately', () => {
    const fixedNow = new Date('2026-03-20T21:00:00.000Z'); // 2026-03-21 in Tehran (1405/01/01)
    const todayRange = resolveStatsDateRange('today', undefined, undefined, fixedNow);
    expect(todayRange.startDate).toBe('2026-03-21');
    expect(todayRange.endDate).toBe('2026-03-21');

    const yesterdayRange = resolveStatsDateRange('yesterday', undefined, undefined, fixedNow);
    expect(yesterdayRange.startDate).toBe('2026-03-20');
    expect(yesterdayRange.endDate).toBe('2026-03-20');

    const weekRange = resolveStatsDateRange('week', undefined, undefined, fixedNow);
    expect(weekRange.startDate).toBe('2026-03-15');
    expect(weekRange.endDate).toBe('2026-03-21');

    const monthRange = resolveStatsDateRange('month', undefined, undefined, fixedNow);
    expect(monthRange.startDate).toBe('2026-02-20');
    expect(monthRange.endDate).toBe('2026-03-21');

    const customRange = resolveStatsDateRange('custom', '۱۴۰۵/۰۱/۱۰', '۱۴۰۵/۰۱/۰۱', fixedNow);
    expect(customRange.startDate).toBe('2026-03-21');
    expect(customRange.endDate).toBe('2026-03-30');

    const longTrend = mergeDailyTrafficTrends(
      [{ viewDate: '2026-03-21', views: 7 }],
      [],
      { startDateKey: '2022-01-01', endDateKey: '2026-03-21' },
    );
    expect(longTrend).toHaveLength(732);
    expect(longTrend[longTrend.length - 1]).toMatchObject({ dateKey: '2026-03-21', views: 7 });
  });

  it('computes placement funnel metrics without mixing direct messenger clicks into funnel rate', () => {
    const articleStat = computePlacementFunnelStats(
      'article_cta',
      { eitaa: 8, whatsapp: 2, phone: 1, contact_form: 1 },
      { modal_open: 2, form_start: 2, phone_reveal: 2 },
    );
    expect(articleStat.directClicks).toBe(10);
    expect(articleStat.conversions).toBe(12);
    expect(articleStat.assistedConversions).toBe(2);
    expect(articleStat.funnelRatePercent).toBe(50);

    const contactStat = computePlacementFunnelStats(
      'contact_page',
      { eitaa: 4, phone: 3, contact_form: 2 },
      { form_start: 4 },
    );
    expect(contactStat.assistedConversions).toBe(2);
    expect(contactStat.funnelRatePercent).toBe(50);

    const headerStat = computePlacementFunnelStats(
      'header',
      { eitaa: 3, whatsapp: 1 },
      { modal_open: 8 },
    );
    expect(headerStat.assistedConversions).toBe(4);
    expect(headerStat.funnelRatePercent).toBe(50);

    const floatingStat = computePlacementFunnelStats('floating_cta', { eitaa: 5 }, {});
    expect(floatingStat.funnelRatePercent).toBeNull();
  });

  it('aggregates post creation dates into sorted Jalali monthly buckets', () => {
    const points = aggregateJalaliContentTrend([
      new Date('2026-04-25T10:00:00.000Z'),
      new Date('2026-03-21T10:00:00.000Z'),
      new Date('2026-03-25T10:00:00.000Z'),
    ]);

    expect(points).toHaveLength(2);
    expect(points[0]?.key).toBe('1405-01');
    expect(points[0]?.count).toBe(2);
    expect(points[1]?.key).toBe('1405-02');
    expect(points[1]?.count).toBe(1);
    expect(formatShortJalaliDayMonth('2026-03-21')).toBe('۰۱/۰۱');
  });

  it('validates split overview, funnel, and admin badges DTO schemas cleanly', () => {
    expect(
      AdminBadgesDtoSchema.safeParse({
        pendingComments: 3,
        newInquiries: 2,
      }).success,
    ).toBe(true);

    expect(calculateRatePercent(5, 200, 1)).toBe(2.5);
    expect(calculateRatePercent(5, 0, 1)).toBe(0);
    expect(calculateDeltaPercent(120, 100)).toBe(20);
    expect(calculateDeltaPercent(80, 100)).toBe(-20);
    expect(calculateDeltaPercent(10, 0)).toBeNull();

    const weekDelta = calculateCompletedPeriodDeltaPercent(
      [
        { dateKey: '2026-03-21', value: 1 }, // incomplete today must be ignored
        { dateKey: '2026-03-20', value: 120 }, // D-1
        { dateKey: '2026-03-13', value: 100 }, // D-8
      ],
      '2026-03-21',
      7,
    );
    expect(weekDelta).toBe(20);

    const staticBreakdown = buildStaticPageBreakdown([
      { pageKey: 'home', views: 50 },
      { pageKey: 'contact', views: 12 },
    ]);
    expect(staticBreakdown).toHaveLength(5);
    expect(staticBreakdown.find((p) => p.pageKey === 'home')?.views).toBe(50);
    expect(staticBreakdown.find((p) => p.pageKey === 'articles')?.views).toBe(0);
    expect(staticBreakdown.find((p) => p.pageKey === 'tools')?.views).toBe(0);

    const trafficSummary = summarizeMonthlyTrafficBreakdowns({
      postDailyRows: [
        {
          viewDate: '2026-03-20',
          views: 20,
          engagedReads: 4,
          totalEngagedSeconds: 200,
          google: 12,
          social: 5,
          direct: 3,
          mobile: 15,
          desktop: 5,
        },
        {
          viewDate: '2026-03-21',
          views: 30,
          engagedReads: 6,
          totalEngagedSeconds: 400,
          google: 20,
          social: 5,
          direct: 5,
          mobile: 20,
          desktop: 10,
        },
      ],
      pageDailyRows: [
        {
          viewDate: '2026-03-21',
          views: 15,
          google: 5,
          social: 5,
          direct: 5,
          mobile: 10,
          desktop: 5,
        },
      ],
      monthStart: '2026-02-20',
      tehranToday: '2026-03-21',
    });
    expect(trafficSummary).toEqual({
      todayPostViews: 30,
      todayPageViews: 15,
      todayViews: 45,
      monthAvgEngagedSeconds: 60,
      channelBreakdown: { google: 37, social: 15, direct: 13 },
      deviceBreakdown: { mobile: 45, desktop: 20 },
    });

    const monthDelta = calculateCompletedPeriodDeltaPercent(
      [
        { dateKey: '2026-03-21', value: 0 }, // incomplete today must be ignored
        { dateKey: shiftTehranDateKey('2026-03-21', -1), value: 300 },
        { dateKey: shiftTehranDateKey('2026-03-21', -31), value: 200 },
      ],
      '2026-03-21',
      30,
    );
    expect(monthDelta).toBe(50);

    const dualTrend = buildDailyTrafficAndConversionTrend(
      '2026-03-21',
      '2026-03-23',
      [{ viewDate: '2026-03-21', views: 10 }],
      [{ viewDate: '2026-03-23', views: 5 }],
      [{ eventDate: '2026-03-21', conversions: 2 }],
    );
    expect(dualTrend).toHaveLength(3);
    expect(dualTrend[0]).toMatchObject({ dateKey: '2026-03-21', views: 10, conversions: 2 });
    expect(dualTrend[1]).toMatchObject({ dateKey: '2026-03-22', views: 0, conversions: 0 });
    expect(dualTrend[2]).toMatchObject({ dateKey: '2026-03-23', views: 5, conversions: 0 });

    expect(
      DashboardOverviewDtoSchema.safeParse({
        kpis: {
          todayViews: 45,
          viewsDeltaPercent: 13,
          viewsMonthDeltaPercent: 25,
          todayPostViews: 30,
          todayPageViews: 15,
          todayConversions: 4,
          conversionsDeltaPercent: -20,
          conversionsMonthDeltaPercent: 10,
          todayIntents: 6,
          monthAvgEngagedSeconds: 75,
          approvedComments: 20,
          pendingComments: 2,
          newInquiries: 1,
        },
        channelBreakdown: { google: 100, social: 20, direct: 30 },
        deviceBreakdown: { mobile: 110, desktop: 40 },
        pageBreakdown: [{ pageKey: 'home', label: 'صفحه اصلی', views: 50 }],
        trafficTrend: dualTrend,
        contentTrend: [{ key: '1405-01', label: 'فروردین ۱۴۰۵', count: 2 }],
        topPosts: { day: [], month: [], allTime: [] },
        pendingCommentsList: [
          {
            id: 5,
            authorName: 'کاربر',
            contentSnippet: 'متن دیدگاه',
            postTitle: 'چک برگشتی',
            postSlug: 'check-bounce',
            createdAt: '2026-03-21T10:00:00.000Z',
          },
        ],
        newInquiriesList: [
          {
            id: 1,
            name: 'علی رضایی',
            phone: '09123456789',
            subject: 'check',
            messageSnippet: 'چک برگشتی دارم',
            sourceChannel: 'google',
          },
        ],
      }).success,
    ).toBe(true);

    expect(
      FunnelStatsDtoSchema.safeParse({
        ctaByChannel: [{ channel: 'eitaa', label: 'پیام‌رسان ایتا', clicks: 5 }],
        ctaIntentsByAction: [
          { action: 'form_start', label: 'شروع تکمیل فرم پرونده', count: 4 },
        ],
        placementFunnel: [
          {
            placement: 'article_cta',
            label: 'باکس انتهای مقاله',
            intents: 3,
            conversions: 2,
          },
        ],
        articleFunnel: {
          views: 250,
          engagedReads: 90,
          article50Reads: 120,
          inlineImpressions: 110,
          bottomImpressions: 75,
          intents: 10,
          conversions: 5,
          avgEngagedSeconds: 64,
        },
        deviceFunnel: [
          {
            deviceType: 'mobile',
            label: 'موبایل',
            views: 220,
            phoneReveals: 4,
            phoneClicks: 3,
            modalOpens: 5,
            formStarts: 3,
            contactFormSubmits: 2,
            eitaaClicks: 6,
            whatsappClicks: 2,
            totalIntents: 12,
            totalConversions: 13,
          },
        ],
        sessionFunnel: {
          intentSessions: 9,
          convertingSessions: 7,
          inquirySessions: 2,
          modalOpenSessions: 4,
          formStartSessions: 3,
          contactLinkSessions: 2,
        },
        ctaVariantPerformance: [
          { variant: 'custom', label: 'سفارشی مقاله', intents: 5, conversions: 3 },
        ],
        topConvertingPosts: [],
        inquiryQuality: { total: 4, unrated: 1, qualified: 2, converted: 1, lowQuality: 0 },
        topInquiryPosts: [],
        categoryPerformance: [
          {
            id: 1,
            name: 'چک',
            postCount: 4,
            periodViews: 120,
            totalViews: 500,
          },
        ],
        topSearchQueries: [{ query: 'چک', searchCount: 8, lastResultCount: 3 }],
        zeroResultQueries: [],
      }).success,
    ).toBe(true);
  });
});
