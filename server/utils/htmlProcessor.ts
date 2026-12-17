import { load } from 'cheerio';
import {
  BLOCK_ELEMENT_TAGS,
  convertSingleNewlinesToBreaks,
  normalizeInlineNodesToBlocks,
} from '~/core/htmlProcessor';
import type { ProcessedArticleHtml, TocItem } from '~/domain/post';

type CheerioDoc = ReturnType<typeof load>;
type CheerioNodes = ReturnType<ReturnType<CheerioDoc['root']>['contents']>;

function normalizeCheerioBlockNodes($: CheerioDoc, nodes: CheerioNodes): string {
  return normalizeInlineNodesToBlocks(nodes.toArray(), {
    getText: (node) => (node.type === 'text' ? node.data : null),
    getTagName: (node) => (node.type === 'tag' ? node.name : null),
    serializeNode: (node) => $.html(node),
  });
}

function normalizeStructureInCheerio($: CheerioDoc): void {
  $('blockquote').each((_, el) => {
    const node = $(el);
    node.html(normalizeCheerioBlockNodes($, node.contents()));
  });

  $.root().html(normalizeCheerioBlockNodes($, $.root().contents()));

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

export function normalizeWordPressHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml || !rawHtml.trim()) {
    return '';
  }

  const $ = load(rawHtml.replace(/\r\n?/g, '\n'), null, false);
  normalizeStructureInCheerio($);
  return $.html();
}

export function sanitizeAndRequirePostContent(rawContent: string): string {
  const cleanContent = sanitizeArticleHtml(normalizeWordPressHtml(rawContent));
  if (!cleanContent.trim()) {
    throw createError({
      statusCode: 400,
      message: 'محتوای اصلی نوشته نمی‌تواند خالی باشد.',
    });
  }
  return cleanContent;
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
