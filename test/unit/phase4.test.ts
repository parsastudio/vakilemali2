import { describe, expect, it } from 'vitest';
import {
  estimateReadingTimeMinutes,
  normalizeLegacyWordPressHtml,
  normalizeWordPressHtml,
  processArticleHtml,
  sanitizeVideoEmbed,
  stripHtmlToText,
} from '~/core/htmlProcessor';
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbListJsonLd,
  buildLegalServiceJsonLd,
} from '~/core/schemaOrg';
import { buildCommentTree, buildTermTree, wouldCreateTermCycle } from '~/core/treeBuilder';

describe('core/htmlProcessor', () => {
  it('strips dangerous scripts, event handlers, and unsafe URIs while building TOC', () => {
    const raw = `
      <h1>عنوان اشتباه داخل متن</h1>
      <p onclick="alert(1)">متن اول <a href="javascript:alert(2)" target="_blank">لینک مخرب</a></p>
      <script>evil()</script>
      <h2>سرفصل اول</h2>
      <h3>زیرفصل</h3>
      <table><tr><th>ستون</th></tr><tr><td>مقدار</td></tr></table>
    `;

    const result = processArticleHtml(raw);
    expect(result.html).not.toContain('<script');
    expect(result.html).not.toContain('onclick');
    expect(result.html).not.toContain('javascript:');
    expect(result.html).not.toContain('<h1>');
    expect(result.html).toContain('<div class="table-scroll-wrapper">');
    expect(result.toc).toEqual([
      { id: 'toc-0', text: 'عنوان اشتباه داخل متن', level: 2 },
      { id: 'toc-1', text: 'سرفصل اول', level: 2 },
      { id: 'toc-2', text: 'زیرفصل', level: 3 },
    ]);
  });

  it('validates Aparat video embeds and rejects arbitrary scripts', () => {
    const validAparat = '<div id="12345"><script type="text/javascript" src="https://www.aparat.com/embed/xyz?data[rnddiv]=12345"></script></div>';
    expect(sanitizeVideoEmbed(validAparat)).toContain('https://www.aparat.com/embed/xyz');

    const evilScript = '<div><script src="https://evil.example.com/steal.js"></script></div>';
    expect(sanitizeVideoEmbed(evilScript)).toBeNull();
  });

  it('normalizes legacy WordPress newline paragraphs, FAQ answers, and table cells safely', () => {
    const legacy = [
      '<strong>خلاصه سریع:</strong>',
      '<ul><li>مورد اول</li></ul>',
      'پاراگراف اول با <a href="https://vakilemali.com/test">لینک</a> داخلی.',
      '',
      'پاراگراف دوم.',
      '<h3>۱. آیا هزینه دارد؟</h3>',
      'بله، هزینه دارد.',
      '<table><tr><td>کیفری: بدون مهلت\nحقوقی: ۲۰ روز</td></tr></table>',
    ].join('\n');

    const normalized = normalizeWordPressHtml(legacy);
    expect(normalized).toContain('<p><strong>خلاصه سریع:</strong></p>');
    expect(normalized).toContain('<p>پاراگراف اول با <a href="https://vakilemali.com/test">لینک</a> داخلی.</p>');
    expect(normalized).toContain('<p>پاراگراف دوم.</p>');
    expect(normalized).toContain('<h3>۱. آیا هزینه دارد؟</h3>\n<p>بله، هزینه دارد.</p>');
    expect(normalized).toContain('<td>کیفری: بدون مهلت<br>حقوقی: ۲۰ روز</td>');
    expect(normalizeWordPressHtml('<p>یک</p><p>دو</p>')).toBe('<p>یک</p>\n<p>دو</p>');
  });

  it('strips legacy WordPress classes and inline styles during migration normalization', () => {
    const dirty = '<h1 style="color:red" data-start="0">تیتر</h1>\n<p class="aligncenter wp-image-12">&nbsp;</p>\nمتن <strong style="font-size:14px">تست</strong>';
    const cleaned = normalizeLegacyWordPressHtml(dirty);
    expect(cleaned).toContain('<h2>تیتر</h2>');
    expect(cleaned).not.toContain('style=');
    expect(cleaned).not.toContain('wp-image-12');
    expect(cleaned).not.toContain('data-start');
    expect(cleaned).toContain('<p>متن <strong>تست</strong></p>');
  });

  it('extracts plain text and estimates reading time cleanly', () => {
    expect(stripHtmlToText('<p>سلام <strong>دنیا</strong></p>', 50)).toBe('سلام دنیا');
    expect(estimateReadingTimeMinutes('<p>متن کوتاه</p>')).toBe(1);
    expect(estimateReadingTimeMinutes(`<p>${'کلمه '.repeat(400)}</p>`)).toBe(3);
  });
});

describe('core/treeBuilder', () => {
  it('builds nested comment tree with newest roots first', () => {
    const tree = buildCommentTree([
      { id: 1, parentId: null, authorName: 'الف', content: 'اول', createdAt: '2025-01-01T10:00:00Z' },
      { id: 2, parentId: 1, authorName: 'پاسخ', content: 'پاسخ به اول', createdAt: '2025-01-01T11:00:00Z' },
      { id: 3, parentId: null, authorName: 'ب', content: 'دوم', createdAt: '2025-01-02T10:00:00Z' },
    ]);

    expect(tree).toHaveLength(2);
    expect(tree[0]?.id).toBe(3);
    expect(tree[1]?.id).toBe(1);
    expect(tree[1]?.replies[0]?.id).toBe(2);
  });

  it('builds hierarchical term tree and detects circular references', () => {
    const terms = [
      { id: 1, name: 'مالی', slug: 'mali', parentId: null },
      { id: 2, name: 'چک', slug: 'check', parentId: 1 },
      { id: 3, name: 'سفته', slug: 'softe', parentId: 2 },
    ];

    const tree = buildTermTree(terms);
    expect(tree).toHaveLength(1);
    expect(tree[0]?.children[0]?.depth).toBe(1);
    expect(tree[0]?.children[0]?.children[0]?.depth).toBe(2);

    expect(wouldCreateTermCycle(terms, 1, 3)).toBe(true);
    expect(wouldCreateTermCycle(terms, 2, 2)).toBe(true);
    expect(wouldCreateTermCycle(terms, 3, 1)).toBe(false);
  });
});

describe('core/schemaOrg', () => {
  it('generates valid BlogPosting and LegalService JSON-LD', () => {
    const config = {
      siteUrl: 'https://vakilemali.com',
      siteName: 'وکیل مالی',
      lawyerName: 'مرضیه توانگر',
      lawyerPhone: '09002450090',
    };

    const blogSchema = buildBlogPostingJsonLd(
      {
        id: 1,
        title: 'چک برگشتی',
        slug: 'چک-برگشتی',
        content: '<p>توضیحات کامل</p>',
        excerpt: 'خلاصه سئو',
        thumbnail: '/uploads/thumb.webp',
        videoLink: null,
        viewCount: 100,
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-02T00:00:00.000Z',
      },
      [{ id: 1, name: 'چک', slug: 'check', parentId: null }],
      config,
    );

    expect(blogSchema['@type']).toBe('BlogPosting');
    expect(blogSchema.headline).toBe('چک برگشتی');

    const breadcrumbSchema = buildBreadcrumbListJsonLd(
      'چک برگشتی',
      'چک-برگشتی',
      { id: 1, name: 'چک', slug: 'check', parentId: null },
      config,
    );
    expect(breadcrumbSchema['@type']).toBe('BreadcrumbList');

    const serviceSchema = buildLegalServiceJsonLd(config);
    expect(serviceSchema['@graph']).toBeDefined();
  });
});
