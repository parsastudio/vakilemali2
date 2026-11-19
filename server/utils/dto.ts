import { SessionDtoSchema, type SessionDto } from '~/domain/auth';
import { PublicCommentDtoSchema, type PublicCommentDto } from '~/domain/comment';
import {
  PostCardDtoSchema,
  PostDetailDtoSchema,
  PostSearchResultDtoSchema,
  type PostCardDto,
  type PostDetailDto,
  type PostSearchResultDto,
} from '~/domain/post';
import { TermPublicDtoSchema, type TermPublicDto } from '~/domain/term';

export function toSessionDto(authenticated: boolean): SessionDto {
  return SessionDtoSchema.parse({
    authenticated,
    role: authenticated ? 'admin' : null,
  });
}

export function toPostCardDto(row: {
  id: number;
  title: string;
  slug: string;
  thumbnail: string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
}): PostCardDto {
  return PostCardDtoSchema.parse({
    id: row.id,
    title: row.title,
    slug: row.slug,
    thumbnail: row.thumbnail ?? null,
    categoryName: row.categoryName ?? null,
    categorySlug: row.categorySlug ?? null,
  });
}

export function toPostSearchResultDto(row: {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  thumbnail: string | null;
}): PostSearchResultDto {
  return PostSearchResultDtoSchema.parse({
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt ?? null,
    thumbnail: row.thumbnail ?? null,
  });
}

export function toPostDetailDto(row: {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  thumbnail: string | null;
  videoLink: string | null;
  viewCount: number;
  createdAt: Date | string;
  updatedAt: Date | string;
}): PostDetailDto {
  return PostDetailDtoSchema.parse({
    id: row.id,
    title: row.title,
    slug: row.slug,
    content: row.content,
    excerpt: row.excerpt ?? null,
    thumbnail: row.thumbnail ?? null,
    videoLink: row.videoLink ?? null,
    viewCount: row.viewCount,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
  });
}

export function toTermPublicDto(row: {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
}): TermPublicDto {
  return TermPublicDtoSchema.parse({
    id: row.id,
    name: row.name,
    slug: row.slug,
    parentId: row.parentId ?? null,
  });
}

export function toPublicCommentDto(row: {
  id: number;
  parentId: number | null;
  authorName: string;
  content: string;
  createdAt: Date | string;
}): PublicCommentDto {
  return PublicCommentDtoSchema.parse({
    id: row.id,
    parentId: row.parentId ?? null,
    authorName: row.authorName,
    content: row.content,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
  });
}
