import { z } from 'zod';
import { normalizeText } from '~/core/normalize';
import { CTA_MODE_VALUES } from '~/domain/enums';

export const CtaModeSchema = z.enum(CTA_MODE_VALUES).default('auto');
export type CtaMode = z.infer<typeof CtaModeSchema>;

export const CTA_CONFIG_FIELDS = [
  'hook',
  'inlineTitle',
  'inlineSub',
  'title',
  'sub',
] as const;

function optionalCtaField(maxLength: number, label: string) {
  return z.preprocess(
    (val) => {
      if (typeof val !== 'string') return undefined;
      const cleaned = normalizeText(val);
      return cleaned || undefined;
    },
    z.string().max(maxLength, `${label} نباید بیشتر از ${maxLength} کاراکتر باشد.`).optional(),
  );
}

export const CtaConfigSchema = z.object({
  hook: optionalCtaField(100, 'قلاب کوتاه سایدبار و موبایل'),
  inlineTitle: optionalCtaField(160, 'تیتر باکس میانه مقاله'),
  inlineSub: optionalCtaField(320, 'توضیح باکس میانه مقاله'),
  title: optionalCtaField(180, 'تیتر باکس انتهای مقاله'),
  sub: optionalCtaField(500, 'توضیح باکس انتهای مقاله'),
});
export type CtaConfig = z.infer<typeof CtaConfigSchema>;

export const NullableCtaConfigSchema = z
  .preprocess((val) => {
    if (!val || typeof val !== 'object' || Array.isArray(val)) return null;
    return val;
  }, CtaConfigSchema.nullable())
  .transform((val) => {
    if (!val) return null;
    const cleanedEntries = Object.entries(val).filter(
      ([, v]) => typeof v === 'string' && v.length > 0,
    );
    return cleanedEntries.length > 0 ? (Object.fromEntries(cleanedEntries) as CtaConfig) : null;
  });

export const ResolvedCtaCopySchema = z.object({
  hook: z.string(),
  inlineTitle: z.string(),
  inlineSub: z.string(),
  title: z.string(),
  sub: z.string(),
  scopeNote: z.string(),
});
export type ResolvedCtaCopy = z.infer<typeof ResolvedCtaCopySchema>;
