export type { ProcessedArticleHtml, TocItem } from '~/domain/post';

export const BLOCK_ELEMENT_TAGS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'dd',
  'details',
  'div',
  'dl',
  'dt',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hgroup',
  'hr',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'ul',
]);

export function convertSingleNewlinesToBreaks(fragment: string): string {
  return fragment
    .replace(/(<br\s*\/?>)[ \t]*\n+/gi, '$1')
    .replace(/\n+[ \t]*(<br\s*\/?>)/gi, '$1')
    .replace(/[ \t]*\n+[ \t]*/g, '<br>');
}

export function normalizeInlineNodesToBlocks<TNode>(
  nodes: readonly TNode[],
  adapter: {
    getText: (node: TNode) => string | null;
    getTagName: (node: TNode) => string | null;
    serializeNode: (node: TNode) => string;
  },
): string {
  const outputParts: string[] = [];
  let pendingHtml = '';

  const flushPending = (): void => {
    const trimmed = pendingHtml.trim();
    pendingHtml = '';
    if (!trimmed) return;

    const withBreaks = convertSingleNewlinesToBreaks(trimmed);
    const textCheck = withBreaks.replace(/<br\s*\/?>|&nbsp;|\u00A0|\s/gi, '');
    if (!textCheck && !/<img\b/i.test(withBreaks)) {
      return;
    }

    outputParts.push(`<p>${withBreaks}</p>`);
  };

  for (const node of nodes) {
    const text = adapter.getText(node);
    if (text !== null) {
      const normalizedText = text.replace(/\r\n?/g, '\n');
      const segments = normalizedText.split(/\n{2,}/);
      pendingHtml += segments[0] ?? '';
      for (let i = 1; i < segments.length; i++) {
        flushPending();
        pendingHtml += segments[i] ?? '';
      }
      continue;
    }

    const tagName = adapter.getTagName(node);
    if (tagName !== null) {
      if (BLOCK_ELEMENT_TAGS.has(tagName.toLowerCase())) {
        flushPending();
        outputParts.push(adapter.serializeNode(node));
      } else {
        pendingHtml += adapter.serializeNode(node);
      }
    }
  }

  flushPending();
  return outputParts.join('\n');
}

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

export function extractPlainTextFromHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml) return '';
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
