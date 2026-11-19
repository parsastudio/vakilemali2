import type { AdminPostStatus, UpsertPostInput } from '~/domain/postAdmin';

export interface ComparablePostState {
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  thumbnail: string | null;
  status: AdminPostStatus;
  approved: boolean;
  videoLink: string | null;
  redirectUrl: string | null;
  categoryIds: number[];
}

function normalizeNullableText(value: string | null | undefined): string {
  return (value ?? '').trim();
}

function normalizeSortedIds(ids: readonly number[]): number[] {
  return Array.from(new Set(ids)).sort((a, b) => a - b);
}

export function hasPostChanged(current: ComparablePostState, next: UpsertPostInput): boolean {
  if (normalizeNullableText(current.title) !== normalizeNullableText(next.title)) return true;
  if (normalizeNullableText(current.slug) !== normalizeNullableText(next.slug)) return true;
  if ((current.content ?? '') !== (next.content ?? '')) return true;
  if (normalizeNullableText(current.excerpt) !== normalizeNullableText(next.excerpt)) return true;
  if (normalizeNullableText(current.thumbnail) !== normalizeNullableText(next.thumbnail)) return true;
  if (current.status !== next.status) return true;
  if (current.approved !== next.approved) return true;
  if (normalizeNullableText(current.videoLink) !== normalizeNullableText(next.videoLink)) return true;
  if (normalizeNullableText(current.redirectUrl) !== normalizeNullableText(next.redirectUrl)) return true;

  const currentCats = normalizeSortedIds(current.categoryIds);
  const nextCats = normalizeSortedIds(next.categoryIds);
  if (currentCats.length !== nextCats.length) return true;

  for (let i = 0; i < currentCats.length; i++) {
    if (currentCats[i] !== nextCats[i]) return true;
  }

  return false;
}
