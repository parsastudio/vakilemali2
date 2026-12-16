import { z } from 'zod';

export const StaticPageKeySchema = z.enum(['home', 'articles', 'about-us', 'contact']);
export type StaticPageKey = z.infer<typeof StaticPageKeySchema>;

export const PageKeySchema = z.enum(['home', 'articles', 'about-us', 'contact', 'post']);
export type PageKey = z.infer<typeof PageKeySchema>;

export const AnalyticsSourceSchema = z.enum(['google', 'social', 'referral', 'direct']);
export type AnalyticsSource = z.infer<typeof AnalyticsSourceSchema>;

export const AnalyticsDeviceSchema = z.enum(['mobile', 'desktop']);
export type AnalyticsDevice = z.infer<typeof AnalyticsDeviceSchema>;

export const CtaChannelSchema = z.enum(['phone', 'eitaa', 'whatsapp', 'contact_form']);
export type CtaChannel = z.infer<typeof CtaChannelSchema>;

export const CtaIntentActionSchema = z.enum(['modal_open', 'phone_reveal']);
export type CtaIntentAction = z.infer<typeof CtaIntentActionSchema>;

export const CtaPlacementSchema = z.enum([
  'header',
  'footer',
  'mobile_drawer',
  'article_cta',
  'article_inline',
  'article_sidebar',
  'floating_cta',
  'home_hero',
  'home_bottom',
  'about_hero',
  'about_cta',
  'contact_page',
]);
export type CtaPlacement = z.infer<typeof CtaPlacementSchema>;

export const TrackViewInputSchema = z
  .object({
    pageKey: PageKeySchema,
    postId: z.coerce.number().int().positive().nullable().default(null),
    sourceChannel: AnalyticsSourceSchema.default('direct'),
    deviceType: AnalyticsDeviceSchema.default('desktop'),
  })
  .refine((data) => (data.pageKey === 'post' ? data.postId !== null : data.postId === null), {
    message: 'شناسه صفحه و مقاله هم‌خوانی ندارد.',
  });

export const TrackEngageInputSchema = z.object({
  postId: z.coerce.number().int().positive(),
  engagedSeconds: z.coerce.number().int().min(1).max(600),
  scrollDepthPercent: z.coerce.number().int().min(0).max(100).default(0),
});

export const TrackCtaInputSchema = z.object({
  channel: CtaChannelSchema,
  placement: CtaPlacementSchema,
  pageKey: PageKeySchema,
  postId: z.coerce.number().int().positive().nullable().default(null),
  attributedPostId: z.coerce.number().int().positive().nullable().default(null),
  sourceChannel: AnalyticsSourceSchema.default('direct'),
  deviceType: AnalyticsDeviceSchema.default('desktop'),
});

export const TrackCtaIntentInputSchema = z.object({
  action: CtaIntentActionSchema,
  placement: CtaPlacementSchema,
  pageKey: PageKeySchema,
  postId: z.coerce.number().int().positive().nullable().default(null),
  attributedPostId: z.coerce.number().int().positive().nullable().default(null),
  sourceChannel: AnalyticsSourceSchema.default('direct'),
  deviceType: AnalyticsDeviceSchema.default('desktop'),
});
