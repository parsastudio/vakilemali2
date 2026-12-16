import sanitizeHtml from 'sanitize-html';

const ALLOWED_ARTICLE_TAGS = [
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
];

const ARTICLE_SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_ARTICLE_TAGS,
  allowedAttributes: {
    '*': ['id', 'class'],
    a: ['href', 'title', 'target', 'rel', 'id', 'class'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading', 'decoding', 'id', 'class'],
    td: ['colspan', 'rowspan', 'id', 'class'],
    th: ['colspan', 'rowspan', 'scope', 'id', 'class'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowProtocolRelative: false,
  transformTags: {
    h1: 'h2',
    a: (tagName, attribs) => ({
      tagName,
      attribs:
        attribs.target === '_blank'
          ? { ...attribs, rel: 'noopener noreferrer' }
          : attribs,
    }),
    img: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        loading: attribs.loading || 'lazy',
        decoding: attribs.decoding || 'async',
      },
    }),
  },
};

export function sanitizeArticleHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml || !rawHtml.trim()) {
    return '';
  }
  return sanitizeHtml(rawHtml, ARTICLE_SANITIZE_OPTIONS);
}
