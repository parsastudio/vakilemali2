import { z } from 'zod';
import {
  ANALYTICS_DEVICE_VALUES,
  ANALYTICS_SOURCE_VALUES,
  CTA_CHANNEL_VALUES,
  CTA_INTENT_ACTION_VALUES,
  CTA_PLACEMENT_VALUES,
  CTA_VARIANT_VALUES,
  STATIC_PAGE_KEY_VALUES,
} from '~/domain/enums';

export const StaticPageKeySchema = z.enum(STATIC_PAGE_KEY_VALUES);
export type StaticPageKey = z.infer<typeof StaticPageKeySchema>;

export const PageKeySchema = z.enum([...STATIC_PAGE_KEY_VALUES, 'post'] as const);
export type PageKey = z.infer<typeof PageKeySchema>;

export const AnalyticsSourceSchema = z.enum(ANALYTICS_SOURCE_VALUES);
export type AnalyticsSource = z.infer<typeof AnalyticsSourceSchema>;

export const AnalyticsDeviceSchema = z.enum(ANALYTICS_DEVICE_VALUES);
export type AnalyticsDevice = z.infer<typeof AnalyticsDeviceSchema>;

export const CtaChannelSchema = z.enum(CTA_CHANNEL_VALUES);
export type CtaChannel = z.infer<typeof CtaChannelSchema>;

export const CtaIntentActionSchema = z.enum(CTA_INTENT_ACTION_VALUES);
export type CtaIntentAction = z.infer<typeof CtaIntentActionSchema>;

export const CtaPlacementSchema = z.enum(CTA_PLACEMENT_VALUES);
export type CtaPlacement = z.infer<typeof CtaPlacementSchema>;

export const CtaVariantSchema = z.enum(CTA_VARIANT_VALUES);
export type CtaVariant = z.infer<typeof CtaVariantSchema>;

export const AnalyticsSessionIdSchema = z.preprocess(
  (val) => {
    if (typeof val !== 'string') return null;
    const cleaned = val
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 32);
    return cleaned.length >= 8 ? cleaned : null;
  },
  z.string().min(8).max(32).nullable(),
);

export const TrackViewInputSchema = z.union([
  z.object({
    pageKey: z.literal('post'),
    postId: z.coerce.number().int().positive(),
    sourceChannel: AnalyticsSourceSchema.default('direct'),
    deviceType: AnalyticsDeviceSchema.default('desktop'),
    sessionId: AnalyticsSessionIdSchema.default(null),
  }),
  z.object({
    pageKey: StaticPageKeySchema,
    postId: z.null().default(null),
    sourceChannel: AnalyticsSourceSchema.default('direct'),
    deviceType: AnalyticsDeviceSchema.default('desktop'),
    sessionId: AnalyticsSessionIdSchema.default(null),
  }),
]);

export const TrackEngageInputSchema = z
  .object({
    postId: z.coerce.number().int().positive(),
    engagedSeconds: z.coerce.number().int().min(0).max(600).default(0),
    scrollDepthPercent: z.coerce.number().int().min(0).max(100).default(0),
    article50Reached: z.boolean().default(false),
    inlineImpression: z.boolean().default(false),
    bottomImpression: z.boolean().default(false),
    sessionId: AnalyticsSessionIdSchema.default(null),
  })
  .refine(
    (data) =>
      data.engagedSeconds > 0 ||
      data.scrollDepthPercent > 0 ||
      data.article50Reached ||
      data.inlineImpression ||
      data.bottomImpression,
    'حداقل یک سیگنال مطالعه یا مشاهده باکس باید ارسال شود.',
  );

const ctaAttributionFields = {
  placement: CtaPlacementSchema,
  pageKey: PageKeySchema,
  postId: z.coerce.number().int().positive().nullable().default(null),
  attributedPostId: z.coerce.number().int().positive().nullable().default(null),
  sourceChannel: AnalyticsSourceSchema.default('direct'),
  deviceType: AnalyticsDeviceSchema.default('desktop'),
  sessionId: AnalyticsSessionIdSchema.default(null),
  ctaVariant: CtaVariantSchema.nullable().default(null),
};

export const TrackCtaInputSchema = z.object({
  channel: CtaChannelSchema,
  ...ctaAttributionFields,
});

export const TrackCtaIntentInputSchema = z.object({
  action: CtaIntentActionSchema,
  ...ctaAttributionFields,
});
