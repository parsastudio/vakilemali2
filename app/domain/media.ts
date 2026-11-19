import { z } from 'zod';
import { PaginationMetaSchema } from '~/domain/common';

export const MediaListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  q: z.string().trim().max(120).default(''),
});
export type MediaListQuery = z.infer<typeof MediaListQuerySchema>;

export const MediaFileDtoSchema = z.object({
  url: z.string(),
  relativePath: z.string(),
  name: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  createdAt: z.string(),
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
export type MediaDeleteInput = z.infer<typeof MediaDeleteInputSchema>;
