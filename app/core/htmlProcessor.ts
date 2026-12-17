export type { ProcessedArticleHtml, TocItem } from '~/domain/post';

const NAMED_HTML_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  zwnj: '\u200C',
  zwj: '\u200D',
  ndash: '–',
  mdash: '—',
  laquo: '«',
  raquo: '»',
};

function decodeHtmlEntities(input: string): string {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : full;
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : full;
    }
    return NAMED_HTML_ENTITIES[entity.toLowerCase()] ?? full;
  });
}

function extractPlainTextFromHtml(rawHtml: string): string {
  const withoutScripts = rawHtml
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');

  const withBlockSpacing = withoutScripts.replace(
    /<\/?(?:address|article|aside|blockquote|br|dd|details|div|dl|dt|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|table|tbody|td|tfoot|th|thead|tr|ul)\b[^>]*>/gi,
    ' ',
  );

  const withoutTags = withBlockSpacing.replace(/<[^>]+>/g, '');
  return decodeHtmlEntities(withoutTags).replace(/\s+/g, ' ').trim();
}

export function stripHtmlToText(rawHtml: string | null | undefined, maxLength = 160): string {
  if (!rawHtml) return '';
  const plain = extractPlainTextFromHtml(rawHtml);
  if (plain.length <= maxLength) {
    return plain;
  }
  return `${plain.slice(0, maxLength).trim()}...`;
}

export function estimateReadingTimeMinutes(rawHtml: string | null | undefined): number {
  if (!rawHtml) return 1;
  const plain = extractPlainTextFromHtml(rawHtml);
  const wordCount = plain ? plain.split(' ').filter(Boolean).length : 0;
  return Math.max(1, Math.ceil(wordCount / 190));
}
