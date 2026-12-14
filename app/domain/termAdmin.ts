import { z } from 'zod';
import {
  normalizedInputSchema,
  normalizedTextSchema,
  NullablePositiveIdSchema,
} from '~/domain/common';

export const AdminTermItemDtoSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  slug: z.string(),
  parentId: z.number().int().positive().nullable(),
  parentName: z.string().nullable(),
  postCount: z.number().int().nonnegative(),
});
export type AdminTermItemDto = z.infer<typeof AdminTermItemDtoSchema>;

export const UpsertTermInputSchema = z.object({
  name: normalizedTextSchema(z.string().min(1, 'نام دسته‌بندی الزامی است.').max(255)),
  slug: normalizedInputSchema(z.string().min(1, 'نامک (Slug) الزامی است.').max(255)),
  parentId: NullablePositiveIdSchema,
});

export const TermPostLinkInputSchema = z.object({
  postId: z.coerce.number().int().positive('شناسه نوشته نامعتبر است.'),
});
