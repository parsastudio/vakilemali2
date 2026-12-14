import { z } from 'zod';
import { normalizeInput, normalizeText } from '~/core/normalize';

export const PaginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});

export const PositiveIdSchema = z.coerce.number().int().positive('شناسه نامعتبر است.');

export const NullablePositiveIdSchema = z
  .preprocess((val) => (val ? val : null), z.coerce.number().int().positive().nullable())
  .default(null);

export function normalizedInputSchema<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((val) => (typeof val === 'string' ? normalizeInput(val) : ''), schema);
}

export function normalizedTextSchema<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((val) => (typeof val === 'string' ? normalizeText(val) : ''), schema);
}

export function optionalTrimmedSchema(
  maxLength?: number,
  maxMsg?: string,
  useUnicodeNormalize = false,
) {
  const base = maxLength ? z.string().max(maxLength, maxMsg) : z.string();
  return z.preprocess(
    (val) => {
      if (typeof val !== 'string') return null;
      const cleaned = useUnicodeNormalize ? normalizeText(val) : val.trim();
      return cleaned || null;
    },
    base
      .nullable()
      .optional()
      .transform((v) => v ?? null),
  );
}

export const optionalEmailSchema = z.preprocess(
  (val) => {
    if (typeof val !== 'string') return null;
    const cleaned = normalizeInput(val);
    return cleaned || null;
  },
  z
    .string()
    .email('فرمت ایمیل نامعتبر است.')
    .max(255)
    .nullable()
    .optional()
    .transform((v) => v ?? null),
);

export const SimplePostItemDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
});
export type SimplePostItemDto = z.infer<typeof SimplePostItemDtoSchema>;
