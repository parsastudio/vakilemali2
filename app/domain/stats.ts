import { z } from 'zod';
import {
  AnalyticsDeviceSchema,
  AnalyticsSourceSchema,
  CtaChannelSchema,
  CtaIntentActionSchema,
  CtaPlacementSchema,
  CtaVariantSchema,
  StaticPageKeySchema,
} from '~/domain/analytics';
import { normalizedInputSchema } from '~/domain/common';

export const StatsPeriodSchema = z
  .enum(['today', 'yesterday', 'week', 'month', 'year', 'custom'])
  .default('today');
export type StatsPeriod = z.infer<typeof StatsPeriodSchema>;

export const FunnelDaysSchema = z.enum(['7', '14', '30', '90']).default('30');
export type FunnelDays = z.infer<typeof FunnelDaysSchema>;

export const FunnelStatsQuerySchema = z.object({
  days: FunnelDaysSchema,
});

export const StatsListQuerySchema = z.object({
  period: StatsPeriodSchema,
  startDate: normalizedInputSchema(z.string().max(16).default('')),
  endDate: normalizedInputSchema(z.string().max(16).default('')),
});

export const AdminBadgesDtoSchema = z.object({
  pendingComments: z.number().int().nonnegative(),
  newInquiries: z.number().int().nonnegative(),
});
export type AdminBadgesDto = z.infer<typeof AdminBadgesDtoSchema>;

export const DashboardKpisDtoSchema = z.object({
  todayViews: z.number().int().nonnegative(),
  viewsDeltaPercent: z.number().nullable(),
  viewsMonthDeltaPercent: z.number().nullable().default(null),
  todayPostViews: z.number().int().nonnegative(),
  todayPageViews: z.number().int().nonnegative(),
  todayConversions: z.number().int().nonnegative(),
  conversionsDeltaPercent: z.number().nullable(),
  conversionsMonthDeltaPercent: z.number().nullable().default(null),
  todayIntents: z.number().int().nonnegative(),
  monthAvgEngagedSeconds: z.number().int().nonnegative(),
  approvedComments: z.number().int().nonnegative(),
  pendingComments: z.number().int().nonnegative(),
  newInquiries: z.number().int().nonnegative(),
});

export const ChannelBreakdownDtoSchema = z.object({
  google: z.number().int().nonnegative(),
  social: z.number().int().nonnegative(),
  direct: z.number().int().nonnegative(),
});

export const DeviceBreakdownDtoSchema = z.object({
  mobile: z.number().int().nonnegative(),
  desktop: z.number().int().nonnegative(),
});

export const PageBreakdownItemSchema = z.object({
  pageKey: StaticPageKeySchema,
  label: z.string(),
  views: z.number().int().nonnegative(),
});

export const CtaChannelStatSchema = z.object({
  channel: CtaChannelSchema,
  label: z.string(),
  clicks: z.number().int().nonnegative(),
});

export const CtaIntentActionStatSchema = z.object({
  action: CtaIntentActionSchema,
  label: z.string(),
  count: z.number().int().nonnegative(),
});

export const CtaIntentPlacementStatSchema = z.object({
  placement: CtaPlacementSchema,
  label: z.string(),
  intents: z.number().int().nonnegative(),
  conversions: z.number().int().nonnegative(),
  directClicks: z.number().int().nonnegative().default(0),
  assistedConversions: z.number().int().nonnegative().default(0),
  funnelRatePercent: z.number().nullable().default(null),
});

export const SearchQueryStatItemSchema = z.object({
  query: z.string(),
  searchCount: z.number().int().nonnegative(),
  lastResultCount: z.number().int().nonnegative().optional(),
});

export const TopConvertingPostItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  views: z.number().int().nonnegative(),
  conversions: z.number().int().nonnegative(),
  avgEngagedSeconds: z.number().int().nonnegative(),
});

export const ContentTrendPointSchema = z.object({
  key: z.string(),
  label: z.string(),
  count: z.number().int().nonnegative(),
});
export type ContentTrendPoint = z.infer<typeof ContentTrendPointSchema>;

export const CategoryPerformanceItemSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  postCount: z.number().int().nonnegative(),
  periodViews: z.number().int().nonnegative().default(0),
  totalViews: z.number().int().nonnegative(),
});

export const TopPostStatItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  views: z.number().int().nonnegative(),
});
export type TopPostStatItem = z.infer<typeof TopPostStatItemSchema>;

export const InquiryQualitySummarySchema = z.object({
  total: z.number().int().nonnegative(),
  unrated: z.number().int().nonnegative(),
  qualified: z.number().int().nonnegative(),
  converted: z.number().int().nonnegative(),
  lowQuality: z.number().int().nonnegative(),
});

export const TopInquiryPostItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  totalInquiries: z.number().int().nonnegative(),
  qualifiedInquiries: z.number().int().nonnegative(),
  convertedInquiries: z.number().int().nonnegative(),
  lowQualityInquiries: z.number().int().nonnegative(),
});

export const ArticleFunnelOverviewSchema = z.object({
  views: z.number().int().nonnegative(),
  engagedReads: z.number().int().nonnegative(),
  article50Reads: z.number().int().nonnegative(),
  inlineImpressions: z.number().int().nonnegative(),
  bottomImpressions: z.number().int().nonnegative(),
  intents: z.number().int().nonnegative(),
  conversions: z.number().int().nonnegative(),
  avgEngagedSeconds: z.number().int().nonnegative(),
});

export const DeviceFunnelItemSchema = z.object({
  deviceType: AnalyticsDeviceSchema,
  label: z.string(),
  views: z.number().int().nonnegative(),
  phoneReveals: z.number().int().nonnegative(),
  phoneClicks: z.number().int().nonnegative(),
  modalOpens: z.number().int().nonnegative(),
  formStarts: z.number().int().nonnegative(),
  contactFormSubmits: z.number().int().nonnegative(),
  eitaaClicks: z.number().int().nonnegative(),
  whatsappClicks: z.number().int().nonnegative(),
  totalIntents: z.number().int().nonnegative(),
  totalConversions: z.number().int().nonnegative(),
});

export const SessionFunnelSummarySchema = z.object({
  intentSessions: z.number().int().nonnegative(),
  convertingSessions: z.number().int().nonnegative(),
  inquirySessions: z.number().int().nonnegative(),
  modalOpenSessions: z.number().int().nonnegative(),
  formStartSessions: z.number().int().nonnegative(),
  contactLinkSessions: z.number().int().nonnegative(),
});

export const CtaVariantPerformanceItemSchema = z.object({
  variant: CtaVariantSchema,
  label: z.string(),
  intents: z.number().int().nonnegative(),
  conversions: z.number().int().nonnegative(),
});

export const TrafficConversionPointSchema = z.object({
  dateKey: z.string(),
  jalaliLabel: z.string(),
  views: z.number().int().nonnegative(),
  conversions: z.number().int().nonnegative(),
});
export type TrafficConversionPoint = z.infer<typeof TrafficConversionPointSchema>;

export const PendingCommentStatItemSchema = z.object({
  id: z.number().int().positive(),
  authorName: z.string(),
  contentSnippet: z.string(),
  postTitle: z.string(),
  postSlug: z.string(),
  createdAt: z.string(),
});

export const NewInquiryStatItemSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  phone: z.string(),
  subject: z.string(),
  messageSnippet: z.string(),
  sourceChannel: AnalyticsSourceSchema.nullable(),
});

export const DashboardOverviewDtoSchema = z.object({
  kpis: DashboardKpisDtoSchema,
  channelBreakdown: ChannelBreakdownDtoSchema,
  deviceBreakdown: DeviceBreakdownDtoSchema,
  pageBreakdown: z.array(PageBreakdownItemSchema),
  trafficTrend: z.array(TrafficConversionPointSchema),
  contentTrend: z.array(ContentTrendPointSchema).default([]),
  topPosts: z.object({
    day: z.array(TopPostStatItemSchema),
    month: z.array(TopPostStatItemSchema),
    allTime: z.array(TopPostStatItemSchema),
  }),
  pendingCommentsList: z.array(PendingCommentStatItemSchema),
  newInquiriesList: z.array(NewInquiryStatItemSchema).default([]),
});
export type DashboardOverviewDto = z.infer<typeof DashboardOverviewDtoSchema>;

export const FunnelStatsDtoSchema = z.object({
  ctaByChannel: z.array(CtaChannelStatSchema),
  ctaIntentsByAction: z.array(CtaIntentActionStatSchema),
  placementFunnel: z.array(CtaIntentPlacementStatSchema).default([]),
  articleFunnel: ArticleFunnelOverviewSchema.default({
    views: 0,
    engagedReads: 0,
    article50Reads: 0,
    inlineImpressions: 0,
    bottomImpressions: 0,
    intents: 0,
    conversions: 0,
    avgEngagedSeconds: 0,
  }),
  deviceFunnel: z.array(DeviceFunnelItemSchema).default([]),
  sessionFunnel: SessionFunnelSummarySchema.default({
    intentSessions: 0,
    convertingSessions: 0,
    inquirySessions: 0,
    modalOpenSessions: 0,
    formStartSessions: 0,
    contactLinkSessions: 0,
  }),
  ctaVariantPerformance: z.array(CtaVariantPerformanceItemSchema).default([]),
  topConvertingPosts: z.array(TopConvertingPostItemSchema),
  inquiryQuality: InquiryQualitySummarySchema,
  topInquiryPosts: z.array(TopInquiryPostItemSchema),
  categoryPerformance: z.array(CategoryPerformanceItemSchema),
  topSearchQueries: z.array(SearchQueryStatItemSchema),
  zeroResultQueries: z.array(SearchQueryStatItemSchema),
});
export type FunnelStatsDto = z.infer<typeof FunnelStatsDtoSchema>;

export const TrafficTrendPointSchema = z.object({
  dateKey: z.string(),
  jalaliLabel: z.string(),
  views: z.number().int().nonnegative(),
  engagedReads: z.number().int().nonnegative().default(0),
  avgEngagedSeconds: z.number().int().nonnegative().default(0),
  intents: z.number().int().nonnegative().default(0),
  conversions: z.number().int().nonnegative().default(0),
});
export type TrafficTrendPoint = z.infer<typeof TrafficTrendPointSchema>;

export const PeriodPostStatItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  periodViews: z.number().int().nonnegative(),
  engagedReads: z.number().int().nonnegative(),
  article50Reads: z.number().int().nonnegative().default(0),
  inlineImpressions: z.number().int().nonnegative().default(0),
  bottomImpressions: z.number().int().nonnegative().default(0),
  avgEngagedSeconds: z.number().int().nonnegative(),
  googleViews: z.number().int().nonnegative(),
  socialViews: z.number().int().nonnegative(),
  conversions: z.number().int().nonnegative(),
  intents: z.number().int().nonnegative(),
});
export type PeriodPostStatItem = z.infer<typeof PeriodPostStatItemSchema>;

export const StatsListDtoSchema = z.object({
  period: StatsPeriodSchema,
  rangeLabel: z.string(),
  totalViews: z.number().int().nonnegative(),
  totalSiteViews: z.number().int().nonnegative(),
  totalPageViews: z.number().int().nonnegative(),
  totalEngagedReads: z.number().int().nonnegative().default(0),
  totalArticle50Reads: z.number().int().nonnegative().default(0),
  totalInlineImpressions: z.number().int().nonnegative().default(0),
  totalBottomImpressions: z.number().int().nonnegative().default(0),
  avgEngagedSeconds: z.number().int().nonnegative().default(0),
  totalConversions: z.number().int().nonnegative(),
  totalIntents: z.number().int().nonnegative(),
  channelBreakdown: z.object({
    google: z.number().int().nonnegative(),
    social: z.number().int().nonnegative(),
  }),
  deviceBreakdown: z.object({
    mobile: z.number().int().nonnegative(),
  }),
  pageBreakdown: z.array(PageBreakdownItemSchema),
  posts: z.array(PeriodPostStatItemSchema),
  overallTrend: z.array(TrafficTrendPointSchema),
});
export type StatsListDto = z.infer<typeof StatsListDtoSchema>;

export const PostChartSeriesDtoSchema = z.object({
  totalViews: z.number().int().nonnegative().default(0),
  totalEngagedReads: z.number().int().nonnegative().default(0),
  totalArticle50Reads: z.number().int().nonnegative().default(0),
  totalInlineImpressions: z.number().int().nonnegative().default(0),
  totalBottomImpressions: z.number().int().nonnegative().default(0),
  totalIntents: z.number().int().nonnegative().default(0),
  totalConversions: z.number().int().nonnegative().default(0),
  avgEngagedSeconds: z.number().int().nonnegative().default(0),
  series: z.array(TrafficTrendPointSchema),
});
export type PostChartSeriesDto = z.infer<typeof PostChartSeriesDtoSchema>;
