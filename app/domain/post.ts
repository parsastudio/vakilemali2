import { z } from 'zod';
import { PaginationMetaSchema } from '~/domain/common';
import { TermPublicDtoSchema } from '~/domain/term';

export const PostSortSchema = z.enum(['newest', 'popular', 'random']).default('newest');
export type PostSort = z.infer<typeof PostSortSchema>;

export const PostQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
  sort: PostSortSchema,
  category: z.string().trim().max(255).optional().default(''),
});
export type PostQuery = z.infer<typeof PostQuerySchema>;

export const PostSearchQuerySchema = z.object({
  q: z.string().trim().max(120).default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(40).default(20),
});
export type PostSearchQuery = z.infer<typeof PostSearchQuerySchema>;

export const PostCardDtoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  slug: z.string(),
  thumbnail: z.string().nullable(),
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
  viewCount: z.number().int().nonnegative(),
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
});
export type ArchivePostsDto = z.infer<typeof ArchivePostsDtoSchema>;

export const PostPageResponseDtoSchema = z.object({
  redirectTo: z.string().nullable(),
  post: PostDetailDtoSchema.nullable(),
  terms: z.array(TermPublicDtoSchema),
  relatedPosts: z.array(PostCardDtoSchema),
});
export type PostPageResponseDto = z.infer<typeof PostPageResponseDtoSchema>;

export const PostViewResultDtoSchema = z.object({
  counted: z.boolean(),
  reason: z.enum(['counted', 'admin', 'bot', 'duplicate', 'not_found']).optional(),
});
export type PostViewResultDto = z.infer<typeof PostViewResultDtoSchema>;
