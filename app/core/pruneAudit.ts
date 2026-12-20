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
  const payload = JSON.stringify(report, null, 2);
  return [
    'گزارش زیر مربوط به بررسی مقالات سایت حقوقی «وکیل مالی» پیش از حذف، بایگانی یا ریدارکت ۳۰۱ است.',
    '',
    'لطفاً برای هر مقاله در آرایه targets بر اساس آمار و لینک‌های ورودی تصمیم پیشنهادی بده:',
    '1. معیار تصمیم: حفظ / ریدارکت ۳۰۱ به مقاله برنده هم‌موضوع / بایگانی (404 یا 410 برای مقالات نامرتبط بدون بازدید و بدون تبدیل).',
    '2. اگر مقاله‌ای در ۳۶۵ روز گذشته تبدیل CTA (`ctaConversions365Days`) یا فرم مشاوره (`inquiries365Days`) یا بازدید ماهانه قابل‌توجه دارد، حتماً هشدار بده تا بی‌دلیل حذف نشود.',
    '3. لینک‌هایی که `sourceInTargetList: true` دارند را نادیده بگیر (چون مقاله مبدأ هم در همین لیست بررسی است).',
    '4. برای تمام لینک‌های زنده (`sourceInTargetList: false`) در صورتی که مقاله مقصد بایگانی یا حذف می‌شود، دقیقاً بر اساس `contextHtml` و `anchorText` پیشنهاد بده که تگ `<a>` چطور حذف یا با لینک مناسب‌تر جایگزین شود تا خوانایی فارسی حفظ شود.',
    '',
    'داده‌های JSON:',
    '```json',
    payload,
    '```',
  ].join('\n');
}
