import { load } from 'cheerio';

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface ProcessedArticleHtml {
  html: string;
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
  img: new Set(['src', 'alt', 'title', 'width', 'height', 'loading']),
};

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
    return { html: '', toc: [] };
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
  });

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

  return {
    html: $.html(),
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

export function sanitizeVideoEmbed(rawEmbed: string | null | undefined): string | null {
  if (!rawEmbed || !rawEmbed.trim()) {
    return null;
  }

  const $ = load(rawEmbed, null, false);
  const allowedHosts = new Set(['www.aparat.com', 'aparat.com']);

  const scriptSrc = $('script').first().attr('src');
  if (scriptSrc) {
    try {
      const url = new URL(scriptSrc);
      if (url.protocol === 'https:' && allowedHosts.has(url.hostname) && url.pathname.startsWith('/embed/')) {
        const containerId = $('div').first().attr('id')?.replace(/[^a-zA-Z0-9_-]/g, '') || 'aparat-embed';
        return `<div id="${containerId}"><script type="text/javascript" src="${url.toString()}"></script></div>`;
      }
    } catch {
      return null;
    }
  }

  const iframeSrc = $('iframe').first().attr('src');
  if (iframeSrc) {
    try {
      const url = new URL(iframeSrc);
      if (url.protocol === 'https:' && allowedHosts.has(url.hostname)) {
        return `<iframe src="${url.toString()}" allowFullScreen="true" loading="lazy" class="w-full aspect-video rounded-xl border-0"></iframe>`;
      }
    } catch {
      return null;
    }
  }

  return null;
}
