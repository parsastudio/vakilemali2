import { extractPlainTextFromHtml } from '~/core/htmlProcessor';
import { normalizeText } from '~/core/normalize';
import type { CtaConfig, CtaMode } from '~/domain/cta';
import type { AdminPostStatus, UpsertPostInput } from '~/domain/postAdmin';

export interface ComparablePostState {
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  thumbnail: string | null;
  status: AdminPostStatus;
  videoLink: string | null;
  redirectUrl: string | null;
  categoryIds: number[];
  ctaMode?: CtaMode;
  ctaOverride?: CtaConfig | null;
}

function normalizeNullableText(value: string | null | undefined): string {
  return (value ?? '').trim();
}

function normalizeSortedIds(ids: readonly number[]): number[] {
  return Array.from(new Set(ids)).sort((a, b) => a - b);
}

function normalizeCtaConfigForCompare(config: CtaConfig | null | undefined): string {
  if (!config) return '';
  const entries = Object.entries(config)
    .map(([k, v]) => [k, typeof v === 'string' ? v.trim() : ''] as const)
    .filter(([, v]) => v.length > 0)
    .sort(([a], [b]) => a.localeCompare(b));
  return entries.length > 0 ? JSON.stringify(Object.fromEntries(entries)) : '';
}

export function hasPostChanged(current: ComparablePostState, next: UpsertPostInput): boolean {
  if (normalizeNullableText(current.title) !== normalizeNullableText(next.title)) return true;
  if (normalizeNullableText(current.slug) !== normalizeNullableText(next.slug)) return true;
  if ((current.content ?? '') !== (next.content ?? '')) return true;
  if (normalizeNullableText(current.excerpt) !== normalizeNullableText(next.excerpt)) return true;
  if (normalizeNullableText(current.thumbnail) !== normalizeNullableText(next.thumbnail)) return true;
  if (current.status !== next.status) return true;
  if (normalizeNullableText(current.videoLink) !== normalizeNullableText(next.videoLink)) return true;
  if (normalizeNullableText(current.redirectUrl) !== normalizeNullableText(next.redirectUrl)) return true;
  if ((current.ctaMode ?? 'auto') !== next.ctaMode) return true;
  if (
    normalizeCtaConfigForCompare(current.ctaOverride) !==
    normalizeCtaConfigForCompare(next.ctaOverride)
  ) {
    return true;
  }

  const currentCats = normalizeSortedIds(current.categoryIds);
  const nextCats = normalizeSortedIds(next.categoryIds);
  if (currentCats.length !== nextCats.length) return true;

  for (let i = 0; i < currentCats.length; i++) {
    if (currentCats[i] !== nextCats[i]) return true;
  }

  return false;
}

export function hasContentTextChanged(
  currentHtml: string | null | undefined,
  nextHtml: string | null | undefined,
): boolean {
  const currentText = normalizeText(extractPlainTextFromHtml(currentHtml))
    .replace(/\s+/g, ' ')
    .trim();
  const nextText = normalizeText(extractPlainTextFromHtml(nextHtml))
    .replace(/\s+/g, ' ')
    .trim();
  return currentText !== nextText;
}
