import { normalizeInput, normalizeText } from '~/core/normalize';
import {
  isReservedPostSlug,
  isValidSingleSegmentSlug,
  safeDecodeUriComponent,
} from '~/core/routeUtils';
import type { PruneAuditResponseDto } from '~/domain/postPrune';

export type PruneLookupToken =
  | { kind: 'id'; postId: number }
  | { kind: 'slug'; slug: string };

function normalizeHost(hostname: string): string {
  return hostname.trim().toLowerCase().replace(/^www\./, '');
}

function resolveSiteHost(siteUrl: string): string {
  try {
    return normalizeHost(new URL(siteUrl).hostname);
  } catch {
    return 'vakilemali.com';
  }
}

export function parsePruneInputLines(raw: string): string[] {
  const seen = new Set<string>();
  const items: string[] = [];

  for (const line of raw.split(/\r?\n/)) {
    const cleaned = normalizeText(line);
    if (!cleaned || seen.has(cleaned)) {
      continue;
    }
    seen.add(cleaned);
    items.push(cleaned);
  }

  return items;
}

export function normalizePruneLookupToken(
  raw: string,
  siteUrl: string,
  options: { allowBareNumericId?: boolean } = {},
): PruneLookupToken | null {
  const trimmed = normalizeText(raw);
  if (!trimmed || trimmed.startsWith('#')) {
    return null;
  }

  const numericCandidate = normalizeInput(trimmed);
  if (/^\d+$/.test(numericCandidate)) {
    if (options.allowBareNumericId && /^[1-9]\d*$/.test(numericCandidate)) {
      return { kind: 'id', postId: Number(numericCandidate) };
    }
    return null;
  }

  if (/^(mailto|tel|javascript|data|sms):/i.test(trimmed)) {
    return null;
  }

  const siteHost = resolveSiteHost(siteUrl);
  let pathPart = trimmed;

  if (trimmed.startsWith('//')) {
    try {
      const parsed = new URL(`https:${trimmed}`);
      if (normalizeHost(parsed.hostname) !== siteHost) {
        return null;
      }
      pathPart = parsed.pathname;
    } catch {
      return null;
    }
  } else if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (normalizeHost(parsed.hostname) !== siteHost) {
        return null;
      }
      pathPart = parsed.pathname;
    } catch {
      return null;
    }
  } else if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(trimmed)) {
    return null;
  }

  const withoutQueryAndHash = pathPart.split('#')[0]?.split('?')[0] ?? '';
  const decoded = safeDecodeUriComponent(withoutQueryAndHash).trim();
  const strippedSlashes = decoded.replace(/^\/+|\/+$/g, '');
  if (!strippedSlashes) {
    return null;
  }

  const shortlinkMatch = /^p\/([1-9]\d*)$/i.exec(strippedSlashes);
  if (shortlinkMatch?.[1]) {
    return { kind: 'id', postId: Number(shortlinkMatch[1]) };
  }

  const normalizedPath = strippedSlashes.replace(/^articles\//i, '');
  if (
    !normalizedPath ||
    normalizedPath.includes('/') ||
    !isValidSingleSegmentSlug(normalizedPath) ||
    isReservedPostSlug(normalizedPath)
  ) {
    return null;
  }

  return { kind: 'slug', slug: normalizedPath };
}

export function resolveInternalLinkTarget(
  rawHref: string,
  siteUrl: string,
): PruneLookupToken | null {
  return normalizePruneLookupToken(rawHref, siteUrl, { allowBareNumericId: false });
}

export function buildPruneAiPromptPayload(report: PruneAuditResponseDto): string {
  return [
    'این گزارش ممیزی مقالات «وکیل مالی» پیش از بایگانی یا ریدارکت ۳۰۱ است.',
    'برای هر مقاله تصمیم بده (حفظ / ۳۰۱ / بایگانی) و اگر بازدید ماهانه، تبدیل CTA یا فرم مشاوره دارد هشدار بده.',
    'لینک‌های دارای `sourceInTargetList: true` را نادیده بگیر و برای لینک‌های زنده (`false`) بر اساس `contextHtml` اصلاح دقیق پیشنهاد بده.',
    '',
    JSON.stringify(report),
  ].join('\n');
}
