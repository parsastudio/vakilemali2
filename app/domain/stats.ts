import { z } from 'zod';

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
  totalViews: z.number().int().nonnegative(),
  approvedComments: z.number().int().nonnegative(),
  pendingComments: z.number().int().nonnegative(),
});
export type DashboardKpisDto = z.infer<typeof DashboardKpisDtoSchema>;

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
});
export type PeriodPostStatItem = z.infer<typeof PeriodPostStatItemSchema>;

export const StatsListDtoSchema = z.object({
  period: StatsPeriodSchema,
  rangeLabel: z.string(),
  totalViews: z.number().int().nonnegative(),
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
