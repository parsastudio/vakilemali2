import { z } from 'zod';
import { normalizedTextSchema, PaginationMetaSchema } from '~/domain/common';

export const MediaListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  q: normalizedTextSchema(z.string().max(120).default('')),
  unusedOnly: z
    .preprocess((val) => val === true || val === 'true' || val === '1', z.boolean())
    .default(false),
});

export const MediaFileDtoSchema = z.object({
  url: z.string(),
  relativePath: z.string(),
  name: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  createdAt: z.string(),
  isUsed: z.boolean().optional(),
});
export type MediaFileDto = z.infer<typeof MediaFileDtoSchema>;

export const MediaListResponseDtoSchema = z.object({
  files: z.array(MediaFileDtoSchema),
  pagination: PaginationMetaSchema,
});
export type MediaListResponseDto = z.infer<typeof MediaListResponseDtoSchema>;

export const MediaUploadResponseDtoSchema = z.object({
  url: z.string(),
  relativePath: z.string(),
  name: z.string(),
  sizeBytes: z.number().int().nonnegative(),
});
export type MediaUploadResponseDto = z.infer<typeof MediaUploadResponseDtoSchema>;

export const MediaDeleteInputSchema = z.object({
  relativePath: z
    .string()
    .trim()
    .min(1, 'مسیر فایل الزامی است.')
    .max(500)
    .refine((val) => !val.includes('..') && !val.startsWith('/'), 'مسیر فایل نامعتبر است.'),
  force: z.boolean().default(false),
});
