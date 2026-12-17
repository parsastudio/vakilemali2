import { z } from 'zod';
import {
  normalizedInputSchema,
  normalizedTextSchema,
  PaginationMetaSchema,
} from '~/domain/common';
import { CtaConfigSchema, CtaModeSchema } from '~/domain/cta';
import { TermPublicDtoSchema } from '~/domain/term';

export const PostSortSchema = z.enum(['newest', 'popular', 'random']).default('newest');
export type PostSort = z.infer<typeof PostSortSchema>;

export const PostQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
  sort: PostSortSchema,
  category: normalizedInputSchema(z.string().max(255).default('')),
});

export const PostSearchQuerySchema = z.object({
  q: normalizedTextSchema(z.string().max(120).default('')),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(40).default(20),
});

export const TocItemSchema = z.object({
  id: z.string(),
  text: z.string(),
  level: z.union([z.literal(2), z.literal(3)]),
});
export type TocItem = z.infer<typeof TocItemSchema>;

export const ProcessedArticleHtmlSchema = z.object({
  html: z.string(),
  htmlBeforeInline: z.string(),
  htmlAfterInline: z.string(),
  hasInlineSplit: z.boolean(),
  toc: z.array(TocItemSchema),
});
export type ProcessedArticleHtml = z.infer<typeof ProcessedArticleHtmlSchema>;

export const PostCardDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  thumbnail: z.string().nullable(),
  excerpt: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  categoryName: z.string().nullable(),
  categorySlug: z.string().nullable(),
});
export type PostCardDto = z.infer<typeof PostCardDtoSchema>;

export const PostSearchResultDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  excerpt: z.string().nullable(),
  thumbnail: z.string().nullable(),
});
export type PostSearchResultDto = z.infer<typeof PostSearchResultDtoSchema>;

export const PostDetailDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  content: z.string(),
  excerpt: z.string().nullable(),
  thumbnail: z.string().nullable(),
  videoLink: z.string().nullable(),
  ctaMode: CtaModeSchema.optional(),
  ctaOverride: CtaConfigSchema.nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type PostDetailDto = z.infer<typeof PostDetailDtoSchema>;

export const HomePostsDtoSchema = z.object({
  latest: z.array(PostCardDtoSchema),
  popular: z.array(PostCardDtoSchema),
});
export type HomePostsDto = z.infer<typeof HomePostsDtoSchema>;

export const ArchivePostsDtoSchema = z.object({
  posts: z.array(PostCardDtoSchema),
  pagination: PaginationMetaSchema,
  categoryNotFound: z.boolean().optional(),
});
export type ArchivePostsDto = z.infer<typeof ArchivePostsDtoSchema>;

export const PostPageResponseDtoSchema = z.object({
  redirectTo: z.string().nullable(),
  post: PostDetailDtoSchema.nullable(),
  terms: z.array(TermPublicDtoSchema),
  relatedPosts: z.array(PostCardDtoSchema),
  ctaCategorySlug: z.string().nullable().default(null),
  categoryCtaConfig: CtaConfigSchema.nullable().default(null),
  processed: ProcessedArticleHtmlSchema.nullable().default(null),
  readingMinutes: z.number().int().positive().default(1),
  isPreview: z.boolean().optional(),
});
export type PostPageResponseDto = z.infer<typeof PostPageResponseDtoSchema>;
