import { load } from 'cheerio';

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface ProcessedArticleHtml {
  html: string;
  htmlBeforeInline: string;
  htmlAfterInline: string;
  hasInlineSplit: boolean;
  toc: TocItem[];
}

const ALLOWED_TAGS = new Set([
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'span',
  'strong',
  'em',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'a',
  'img',
  'blockquote',
  'pre',
  'code',
  'br',
  'hr',
  'div',
]);

const ALLOWED_GLOBAL_ATTRS = new Set(['id', 'class']);

const ALLOWED_TAG_ATTRS: Record<string, Set<string>> = {
  a: new Set(['href', 'title', 'target', 'rel', 'id']),
  img: new Set(['src', 'alt', 'title', 'width', 'height', 'loading', 'decoding']),
  td: new Set(['colspan', 'rowspan']),
  th: new Set(['colspan', 'rowspan', 'scope']),
};

const BLOCK_ELEMENT_TAGS = new Set([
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

const LEGACY_ATTRS_TO_STRIP = ['style', 'data-start', 'data-end', 'data-is-only-node'];
const LEGACY_WP_CLASS_REGEX = /^(?:wp-|align(?:left|right|center|none)|size-)/i;

type CheerioDoc = ReturnType<typeof load>;
type CheerioNodes = ReturnType<ReturnType<CheerioDoc['root']>['contents']>;

function convertSingleNewlinesToBreaks(fragment: string): string {
  return fragment
    .replace(/(<br\s*\/?>)[ \t]*\n+/gi, '$1')
    .replace(/\n+[ \t]*(<br\s*\/?>)/gi, '$1')
    .replace(/[ \t]*\n+[ \t]*/g, '<br>');
}

function normalizeInlineNodesToBlocks($: CheerioDoc, nodes: CheerioNodes): string {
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

  for (const node of nodes.toArray()) {
    if (node.type === 'text') {
      const normalizedText = node.data.replace(/\r\n?/g, '\n');
      const segments = normalizedText.split(/\n{2,}/);
      pendingHtml += segments[0] ?? '';
      for (let i = 1; i < segments.length; i++) {
        flushPending();
        pendingHtml += segments[i] ?? '';
      }
      continue;
    }

    if (node.type === 'tag') {
      const tagName = node.name.toLowerCase();
      if (BLOCK_ELEMENT_TAGS.has(tagName)) {
        flushPending();
        outputParts.push($.html(node));
      } else {
        pendingHtml += $.html(node);
      }
    }
  }

  flushPending();
  return outputParts.join('\n');
}

function normalizeStructureInCheerio($: CheerioDoc): void {
  $('blockquote').each((_, el) => {
    const node = $(el);
    node.html(normalizeInlineNodesToBlocks($, node.contents()));
  });

  $.root().html(normalizeInlineNodesToBlocks($, $.root().contents()));

  $('p, td, th').each((_, el) => {
    const node = $(el);
    const hasBlockChild = node
      .children()
      .toArray()
      .some((child) => child.type === 'tag' && BLOCK_ELEMENT_TAGS.has(child.name.toLowerCase()));
    if (hasBlockChild) return;

    const rawInner = (node.html() ?? '').replace(/\r\n?/g, '\n').trim();
    if (!rawInner) return;

    if (rawInner.includes('\n')) {
      node.html(convertSingleNewlinesToBreaks(rawInner));
    }
  });

  $('p').each((_, el) => {
    const node = $(el);
    if (node.find('img').length > 0) return;
    const text = node.text().replace(/\u00A0/g, ' ').trim();
    if (!text) {
      node.remove();
    }
  });
}

function normalizeCheerioDocument(
  rawHtml: string | null | undefined,
  transform?: ($: CheerioDoc) => void,
): string {
  if (!rawHtml || !rawHtml.trim()) {
    return '';
  }

  const $ = load(rawHtml.replace(/\r\n?/g, '\n'), null, false);
  transform?.($);
  normalizeStructureInCheerio($);
  return $.html();
}

export function normalizeWordPressHtml(rawHtml: string | null | undefined): string {
  return normalizeCheerioDocument(rawHtml);
}

export function normalizeLegacyWordPressHtml(rawHtml: string | null | undefined): string {
  return normalizeCheerioDocument(rawHtml, ($) => {
    $('h1').each((_, el) => {
      if (el.type === 'tag') {
        el.tagName = 'h2';
      }
    });

    $('*').each((_, el) => {
      if (el.type !== 'tag') return;
      const node = $(el);

      for (const attr of LEGACY_ATTRS_TO_STRIP) {
        node.removeAttr(attr);
      }

      const rawClass = node.attr('class');
      if (rawClass) {
        const kept = rawClass
          .split(/\s+/)
          .map((c) => c.trim())
          .filter((c) => c.length > 0 && !LEGACY_WP_CLASS_REGEX.test(c));
        if (kept.length > 0) {
          node.attr('class', kept.join(' '));
        } else {
          node.removeAttr('class');
        }
      }
    });

    $('li').each((_, el) => {
      if (el.type !== 'tag') return;
      const firstChild = el.children[0];
      if (firstChild && firstChild.type === 'text') {
        firstChild.data = firstChild.data.replace(/^[ \t]+/, '');
      }
    });
  });
}

function isUnsafeUri(rawValue: string): boolean {
  const cleaned = Array.from(rawValue)
    .filter((ch) => ch.charCodeAt(0) > 0x20)
    .join('')
    .toLowerCase();
  return (
    cleaned.startsWith('javascript:') ||
    cleaned.startsWith('data:') ||
    cleaned.startsWith('vbscript:')
  );
}

export function processArticleHtml(rawHtml: string | null | undefined): ProcessedArticleHtml {
  if (!rawHtml || !rawHtml.trim()) {
    return {
      html: '',
      htmlBeforeInline: '',
      htmlAfterInline: '',
      hasInlineSplit: false,
      toc: [],
    };
  }

  const $ = load(rawHtml, null, false);

  $('h1').each((_, el) => {
    if (el.type === 'tag') {
      el.tagName = 'h2';
    }
  });

  $('*').each((_, el) => {
    if (el.type !== 'tag' && el.type !== 'script' && el.type !== 'style') {
      return;
    }

    const tagName = el.name.toLowerCase();
    if (!ALLOWED_TAGS.has(tagName)) {
      $(el).remove();
      return;
    }

    const attrs = el.attribs || {};
    for (const attr of Object.keys(attrs)) {
      const attrLower = attr.toLowerCase();
      if (attrLower.startsWith('on')) {
        $(el).removeAttr(attr);
        continue;
      }

      if (attrLower === 'href' || attrLower === 'src') {
        const value = attrs[attr] ?? '';
        if (isUnsafeUri(value)) {
          $(el).removeAttr(attr);
          continue;
        }
      }

      const allowedForTag = ALLOWED_TAG_ATTRS[tagName];
      if (!ALLOWED_GLOBAL_ATTRS.has(attrLower) && !allowedForTag?.has(attrLower)) {
        $(el).removeAttr(attr);
      }
    }

    if (tagName === 'a' && $(el).attr('target') === '_blank') {
      $(el).attr('rel', 'noopener noreferrer');
    }

    if (tagName === 'img') {
      if (!$(el).attr('loading')) {
        $(el).attr('loading', 'lazy');
      }
      if (!$(el).attr('decoding')) {
        $(el).attr('decoding', 'async');
      }
    }
  });

  normalizeStructureInCheerio($);

  $('table').each((_, el) => {
    const table = $(el);
    if (!table.parent().hasClass('table-scroll-wrapper')) {
      table.wrap('<div class="table-scroll-wrapper"></div>');
    }
  });

  const toc: TocItem[] = [];
  $('h2, h3').each((_, el) => {
    if (el.type !== 'tag') return;
    const heading = $(el);
    const text = heading.text().trim();
    if (!text) return;

    const id = `toc-${toc.length}`;
    const level: 2 | 3 = el.name.toLowerCase() === 'h2' ? 2 : 3;
    heading.attr('id', id);
    toc.push({ id, text, level });
  });

  const fullHtml = $.html();
  const topLevelNodes = $.root().children().toArray();
  const h2Positions: number[] = [];
  for (let i = 0; i < topLevelNodes.length; i++) {
    const node = topLevelNodes[i];
    if (node && node.type === 'tag' && node.name.toLowerCase() === 'h2') {
      h2Positions.push(i);
    }
  }

  const totalWords = $.text().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
  let htmlBeforeInline = fullHtml;
  let htmlAfterInline = '';
  let hasInlineSplit = false;

  if (h2Positions.length >= 3 && totalWords >= 250) {
    const targetH2Offset = Math.max(1, Math.floor(h2Positions.length * 0.4));
    const splitNodeIndex = h2Positions[targetH2Offset];
    if (splitNodeIndex !== undefined && splitNodeIndex > 0 && splitNodeIndex < topLevelNodes.length) {
      const beforePart = topLevelNodes
        .slice(0, splitNodeIndex)
        .map((n) => $.html(n))
        .join('\n')
        .trim();
      const afterPart = topLevelNodes
        .slice(splitNodeIndex)
        .map((n) => $.html(n))
        .join('\n')
        .trim();

      if (beforePart && afterPart) {
        htmlBeforeInline = beforePart;
        htmlAfterInline = afterPart;
        hasInlineSplit = true;
      }
    }
  }

  return {
    html: fullHtml,
    htmlBeforeInline,
    htmlAfterInline,
    hasInlineSplit,
    toc,
  };
}

export function stripHtmlToText(rawHtml: string | null | undefined, maxLength = 160): string {
  if (!rawHtml) return '';
  const $ = load(rawHtml, null, false);
  const plain = $.text().replace(/\s+/g, ' ').trim();
  if (plain.length <= maxLength) {
    return plain;
  }
  return `${plain.slice(0, maxLength).trim()}...`;
}

export function estimateReadingTimeMinutes(rawHtml: string | null | undefined): number {
  if (!rawHtml) return 1;
  const $ = load(rawHtml, null, false);
  const wordCount = $.text().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 190));
}
