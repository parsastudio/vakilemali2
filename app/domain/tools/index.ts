import { z } from 'zod';
import { isValidSingleSegmentSlug } from '~/core/routeUtils';
import { normalizedTextSchema, optionalTrimmedSchema } from '~/domain/common';

export const TOOL_CATEGORY_VALUES = [
  'inheritance',
  'financial',
  'litigation',
  'family',
  'contracts',
  'labor',
] as const;

export const ToolCategorySchema = z.enum(TOOL_CATEGORY_VALUES);
export type ToolCategory = z.infer<typeof ToolCategorySchema>;

export const ToolStatusSchema = z.enum(['live', 'coming_soon']);
export type ToolStatus = z.infer<typeof ToolStatusSchema>;

export const ToolIconNameSchema = z.enum([
  'scale',
  'calculator',
  'landmark',
  'file-text',
  'banknote',
  'briefcase',
]);
export type ToolIconName = z.infer<typeof ToolIconNameSchema>;

export const ToolMetaSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'نامک ابزار الزامی است.')
    .max(120)
    .refine(isValidSingleSegmentSlug, 'نامک ابزار نامعتبر است.'),
  path: z.string().regex(/^\/tools\/[^/]+$/, 'مسیر ابزار باید با /tools/ شروع شود.'),
  title: normalizedTextSchema(z.string().min(3).max(160)),
  shortTitle: normalizedTextSchema(z.string().min(2).max(60)),
  description: normalizedTextSchema(z.string().min(10).max(260)),
  category: ToolCategorySchema,
  status: ToolStatusSchema,
  iconName: ToolIconNameSchema,
  legalBasis: normalizedTextSchema(z.string().min(3).max(180)),
  lastReviewedIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'فرمت تاریخ بازبینی نامعتبر است.'),
  estimatedMinutes: z.number().int().min(1).max(30).default(2),
});
export type ToolMeta = z.infer<typeof ToolMetaSchema>;

export const ToolFormulaSectionSchema = z.object({
  title: normalizedTextSchema(z.string().min(3).max(140)),
  summary: normalizedTextSchema(z.string().min(10).max(1200)),
  legalCitation: optionalTrimmedSchema(220),
});
export type ToolFormulaSection = z.infer<typeof ToolFormulaSectionSchema>;

export const ToolMistakeItemSchema = z.object({
  title: normalizedTextSchema(z.string().min(3).max(140)),
  description: normalizedTextSchema(z.string().min(10).max(500)),
  articleSlug: optionalTrimmedSchema(255),
  articleLabel: optionalTrimmedSchema(120),
});
export type ToolMistakeItem = z.infer<typeof ToolMistakeItemSchema>;

export const ToolFaqItemSchema = z.object({
  question: normalizedTextSchema(z.string().min(5).max(200)),
  answer: normalizedTextSchema(z.string().min(10).max(800)),
});
export type ToolFaqItem = z.infer<typeof ToolFaqItemSchema>;

export const ToolResultCalloutToneSchema = z.enum(['info', 'action']);
export type ToolResultCalloutTone = z.infer<typeof ToolResultCalloutToneSchema>;
