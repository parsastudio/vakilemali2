import { z } from 'zod';

export const AdminTermItemDtoSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  slug: z.string(),
  parentId: z.number().int().positive().nullable(),
  parentName: z.string().nullable(),
  postCount: z.number().int().nonnegative(),
});
export type AdminTermItemDto = z.infer<typeof AdminTermItemDtoSchema>;

export interface AdminTermTreeNode extends AdminTermItemDto {
  depth: number;
  children: AdminTermTreeNode[];
}

export const UpsertTermInputSchema = z.object({
  name: z.string().min(1, 'نام دسته‌بندی الزامی است.').max(255),
  slug: z.string().min(1, 'نامک (Slug) الزامی است.').max(255),
  parentId: z.coerce.number().int().positive().nullable().default(null),
});
export type UpsertTermInput = z.infer<typeof UpsertTermInputSchema>;

export const TermPostItemDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
});
export type TermPostItemDto = z.infer<typeof TermPostItemDtoSchema>;

export const TermPostLinkInputSchema = z.object({
  postId: z.coerce.number().int().positive('شناسه نوشته نامعتبر است.'),
});
export type TermPostLinkInput = z.infer<typeof TermPostLinkInputSchema>;
