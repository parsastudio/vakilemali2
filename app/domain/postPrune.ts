import { z } from 'zod';
import { normalizedTextSchema } from '~/domain/common';
import { AdminPostStatusSchema } from '~/domain/postAdmin';

export const PruneAuditInputSchema = z.object({
  inputs: z
    .array(normalizedTextSchema(z.string().min(1).max(500)))
    .min(1, 'حداقل یک اسلاگ، لینک یا شناسه مقاله وارد کنید.')
    .max(100, 'در هر بار بررسی حداکثر ۱۰۰ مورد مجاز است.'),
});
export type PruneAuditInput = z.infer<typeof PruneAuditInputSchema>;

export const PruneTargetMetricsDtoSchema = z.object({
  viewsLast30Days: z.number().int().nonnegative(),
  viewsLast365Days: z.number().int().nonnegative(),
  totalViews: z.number().int().nonnegative(),
  engagedReads30Days: z.number().int().nonnegative(),
  ctaConversions365Days: z.number().int().nonnegative(),
  inquiries365Days: z.number().int().nonnegative(),
});
export type PruneTargetMetricsDto = z.infer<typeof PruneTargetMetricsDtoSchema>;

export const PruneIncomingLinkDtoSchema = z.object({
  sourcePostId: z.number().int().positive(),
  sourceTitle: z.string(),
  sourceSlug: z.string(),
  sourceViewsLast30Days: z.number().int().nonnegative(),
  sourceInTargetList: z.boolean(),
  rawHref: z.string(),
  anchorText: z.string(),
  contextHtml: z.string(),
  contextText: z.string(),
});
export type PruneIncomingLinkDto = z.infer<typeof PruneIncomingLinkDtoSchema>;

export const PruneTargetResultDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  status: AdminPostStatusSchema,
  redirectUrl: z.string().nullable(),
  metrics: PruneTargetMetricsDtoSchema,
  incomingLinksCount: z.number().int().nonnegative(),
  incomingLinks: z.array(PruneIncomingLinkDtoSchema),
});
export type PruneTargetResultDto = z.infer<typeof PruneTargetResultDtoSchema>;

export const PruneAuditSummaryDtoSchema = z.object({
  requestedCount: z.number().int().nonnegative(),
  matchedCount: z.number().int().nonnegative(),
  notFoundCount: z.number().int().nonnegative(),
  totalIncomingLinks: z.number().int().nonnegative(),
  liveIncomingLinksCount: z.number().int().nonnegative(),
});
export type PruneAuditSummaryDto = z.infer<typeof PruneAuditSummaryDtoSchema>;

export const PruneAuditResponseDtoSchema = z.object({
  generatedAt: z.string(),
  summary: PruneAuditSummaryDtoSchema,
  targets: z.array(PruneTargetResultDtoSchema),
  notFoundInputs: z.array(z.string()),
});
export type PruneAuditResponseDto = z.infer<typeof PruneAuditResponseDtoSchema>;
