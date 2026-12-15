import type { SessionDto } from '~/domain/auth';
import type { PublicCommentDto } from '~/domain/comment';
import type { CtaConfig, CtaMode } from '~/domain/cta';
import type { PostCardDto, PostDetailDto, PostSearchResultDto } from '~/domain/post';
import type { TermPublicDto } from '~/domain/term';

export function toSessionDto(authenticated: boolean): SessionDto {
  return {
    authenticated,
    role: authenticated ? 'admin' : null,
  };
}

export function toPostCardDto(row: {
  id: number;
  title: string;
  slug: string;
  thumbnail: string | null;
  excerpt?: string | null;
  updatedAt?: Date | string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
}): PostCardDto {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    thumbnail: row.thumbnail ?? null,
    excerpt: row.excerpt ?? null,
    updatedAt: row.updatedAt
      ? row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : row.updatedAt
      : null,
    categoryName: row.categoryName ?? null,
    categorySlug: row.categorySlug ?? null,
  };
}

export function toPostSearchResultDto(row: {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  thumbnail: string | null;
}): PostSearchResultDto {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt ?? null,
    thumbnail: row.thumbnail ?? null,
  };
}

export function toPostDetailDto(row: {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  thumbnail: string | null;
  videoLink: string | null;
  ctaMode?: CtaMode;
  ctaOverride?: CtaConfig | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}): PostDetailDto {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    content: row.content,
    excerpt: row.excerpt ?? null,
    thumbnail: row.thumbnail ?? null,
    videoLink: row.videoLink ?? null,
    ctaMode: row.ctaMode ?? 'auto',
    ctaOverride: row.ctaOverride ?? null,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
  };
}

export function toTermPublicDto(row: {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  ctaConfig?: CtaConfig | null;
}): TermPublicDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    parentId: row.parentId ?? null,
    ctaConfig: row.ctaConfig ?? null,
  };
}

export function toPublicCommentDto(row: {
  id: number;
  parentId: number | null;
  authorName: string;
  content: string;
  createdAt: Date | string;
  isOfficialReply?: boolean;
}): PublicCommentDto {
  return {
    id: row.id,
    parentId: row.parentId ?? null,
    authorName: row.authorName,
    content: row.content,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    isOfficialReply: Boolean(row.isOfficialReply),
  };
}
