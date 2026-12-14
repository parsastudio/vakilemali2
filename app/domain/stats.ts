import { z } from 'zod';
import {
  CtaChannelSchema,
  CtaPlacementSchema,
  StaticPageKeySchema,
} from '~/domain/analytics';

export const StatsPeriodSchema = z
  .enum(['today', 'yesterday', 'week', 'month', 'year', 'custom'])
  .default('today');
export type StatsPeriod = z.infer<typeof StatsPeriodSchema>;

export const StatsListQuerySchema = z.object({
  period: StatsPeriodSchema,
  startDate: z.string().trim().max(16).optional().default(''),
  endDate: z.string().trim().max(16).optional().default(''),
});
export type StatsListQuery = z.infer<typeof StatsListQuerySchema>;

export const DashboardKpisDtoSchema = z.object({
  totalPosts: z.number().int().nonnegative(),
  todayViews: z.number().int().nonnegative(),
  todayPostViews: z.number().int().nonnegative(),
  todayPageViews: z.number().int().nonnegative(),
  totalViews: z.number().int().nonnegative(),
  todayConversions: z.number().int().nonnegative(),
  monthAvgEngagedSeconds: z.number().int().nonnegative(),
  approvedComments: z.number().int().nonnegative(),
  pendingComments: z.number().int().nonnegative(),
});
export type DashboardKpisDto = z.infer<typeof DashboardKpisDtoSchema>;

export const ChannelBreakdownDtoSchema = z.object({
  google: z.number().int().nonnegative(),
  social: z.number().int().nonnegative(),
  direct: z.number().int().nonnegative(),
});
export type ChannelBreakdownDto = z.infer<typeof ChannelBreakdownDtoSchema>;

export const DeviceBreakdownDtoSchema = z.object({
  mobile: z.number().int().nonnegative(),
  desktop: z.number().int().nonnegative(),
});
export type DeviceBreakdownDto = z.infer<typeof DeviceBreakdownDtoSchema>;

export const PageBreakdownItemSchema = z.object({
  pageKey: StaticPageKeySchema,
  label: z.string(),
  views: z.number().int().nonnegative(),
});
export type PageBreakdownItem = z.infer<typeof PageBreakdownItemSchema>;

export const CtaChannelStatSchema = z.object({
  channel: CtaChannelSchema,
  label: z.string(),
  clicks: z.number().int().nonnegative(),
});
export type CtaChannelStat = z.infer<typeof CtaChannelStatSchema>;

export const CtaPlacementStatSchema = z.object({
  placement: CtaPlacementSchema,
  label: z.string(),
  clicks: z.number().int().nonnegative(),
});
export type CtaPlacementStat = z.infer<typeof CtaPlacementStatSchema>;

export const SearchQueryStatItemSchema = z.object({
  query: z.string(),
  searchCount: z.number().int().nonnegative(),
  lastResultCount: z.number().int().nonnegative(),
});
export type SearchQueryStatItem = z.infer<typeof SearchQueryStatItemSchema>;

export const TopConvertingPostItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  views: z.number().int().nonnegative(),
  conversions: z.number().int().nonnegative(),
  avgEngagedSeconds: z.number().int().nonnegative(),
});
export type TopConvertingPostItem = z.infer<typeof TopConvertingPostItemSchema>;

export const ContentTrendPointSchema = z.object({
  key: z.string(),
  label: z.string(),
  count: z.number().int().nonnegative(),
});
export type ContentTrendPoint = z.infer<typeof ContentTrendPointSchema>;

export const CategoryPerformanceItemSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  slug: z.string(),
  postCount: z.number().int().nonnegative(),
  totalViews: z.number().int().nonnegative(),
  avgViews: z.number().nonnegative(),
});
export type CategoryPerformanceItem = z.infer<typeof CategoryPerformanceItemSchema>;

export const TopPostStatItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  views: z.number().int().nonnegative(),
});
export type TopPostStatItem = z.infer<typeof TopPostStatItemSchema>;

export const RecentCommentStatItemSchema = z.object({
  id: z.number().int().positive(),
  authorName: z.string(),
  contentSnippet: z.string(),
  postTitle: z.string(),
  postSlug: z.string(),
  createdAt: z.string(),
});
export type RecentCommentStatItem = z.infer<typeof RecentCommentStatItemSchema>;

export const DashboardOverviewDtoSchema = z.object({
  kpis: DashboardKpisDtoSchema,
  channelBreakdown: ChannelBreakdownDtoSchema,
  deviceBreakdown: DeviceBreakdownDtoSchema,
  pageBreakdown: z.array(PageBreakdownItemSchema),
  ctaByChannel: z.array(CtaChannelStatSchema),
  ctaByPlacement: z.array(CtaPlacementStatSchema),
  topConvertingPosts: z.array(TopConvertingPostItemSchema),
  topSearchQueries: z.array(SearchQueryStatItemSchema),
  zeroResultQueries: z.array(SearchQueryStatItemSchema),
  contentTrend: z.array(ContentTrendPointSchema),
  categoryPerformance: z.array(CategoryPerformanceItemSchema),
  topPosts: z.object({
    day: z.array(TopPostStatItemSchema),
    month: z.array(TopPostStatItemSchema),
    allTime: z.array(TopPostStatItemSchema),
  }),
  recentComments: z.array(RecentCommentStatItemSchema),
});
export type DashboardOverviewDto = z.infer<typeof DashboardOverviewDtoSchema>;

export const TrafficTrendPointSchema = z.object({
  dateKey: z.string(),
  jalaliLabel: z.string(),
  views: z.number().int().nonnegative(),
});
export type TrafficTrendPoint = z.infer<typeof TrafficTrendPointSchema>;

export const PeriodPostStatItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  periodViews: z.number().int().nonnegative(),
  engagedReads: z.number().int().nonnegative(),
  avgEngagedSeconds: z.number().int().nonnegative(),
  googleViews: z.number().int().nonnegative(),
  socialViews: z.number().int().nonnegative(),
  conversions: z.number().int().nonnegative(),
});
export type PeriodPostStatItem = z.infer<typeof PeriodPostStatItemSchema>;

export const StatsListDtoSchema = z.object({
  period: StatsPeriodSchema,
  rangeLabel: z.string(),
  totalViews: z.number().int().nonnegative(),
  totalSiteViews: z.number().int().nonnegative(),
  totalPageViews: z.number().int().nonnegative(),
  totalConversions: z.number().int().nonnegative(),
  channelBreakdown: ChannelBreakdownDtoSchema,
  deviceBreakdown: DeviceBreakdownDtoSchema,
  pageBreakdown: z.array(PageBreakdownItemSchema),
  topPost: PeriodPostStatItemSchema.nullable(),
  posts: z.array(PeriodPostStatItemSchema),
  overallTrend: z.array(TrafficTrendPointSchema),
});
export type StatsListDto = z.infer<typeof StatsListDtoSchema>;

export const PostChartSeriesDtoSchema = z.object({
  postId: z.number().int().positive(),
  title: z.string(),
  series: z.array(TrafficTrendPointSchema),
});
export type PostChartSeriesDto = z.infer<typeof PostChartSeriesDtoSchema>;
