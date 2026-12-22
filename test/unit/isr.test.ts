import { describe, expect, it } from 'vitest';
import {
  buildCanonicalUrl,
  isReservedPostSlug,
  isSafeRedirectUrl,
  isSelfRedirectTarget,
  isValidSingleSegmentSlug,
  resolveTrailingSlashRedirect,
} from '~/core/routeUtils';
import { ArchivePostsDtoSchema } from '~/domain/post';
import { getLiveTools, getToolBySlug } from '~/core/tools/registry';
import {
  buildToolPageIsrKey,
  classifyPublicPageForIsr,
  hashCacheSegment,
} from '#server/utils/isrKeys';

describe('server/utils/isrKeys', () => {
  it('generates distinct collision-free cache keys for Persian UTF-8 slugs', () => {
    const k1 = classifyPublicPageForIsr('/%DA%86%DA%A9-%D8%A8%D8%B1%DA%AF%D8%B4%D8%AA%DB%8C', new URLSearchParams());
    const k2 = classifyPublicPageForIsr('/%D8%B7%D9%84%D8%A7%D9%82-%D8%AA%D9%88%D8%A7%D9%81%D9%82%DB%8C', new URLSearchParams());

    expect(k1).not.toBeNull();
    expect(k2).not.toBeNull();
    expect(k1).not.toBe(k2);
    expect(k1).toBe(`page:post:${hashCacheSegment('چک-برگشتی')}`);
  });

  it('bypasses admin, login, api, uploads, shortlinks /p/ and random archive sort', () => {
    expect(classifyPublicPageForIsr('/admin/posts', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/login', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/api/posts/home', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/uploads/2026/a.webp', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/sitemap.xml', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/p/123', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/articles', new URLSearchParams('sort=random'))).toBeNull();
    expect(classifyPublicPageForIsr('/draft-article', new URLSearchParams('preview=true'))).toBeNull();
  });

  it('caches home, static pages, and non-random archive pages deterministically', () => {
    const home = classifyPublicPageForIsr('/', new URLSearchParams('utm_source=telegram'));
    expect(home).toBe('page:home:index');

    const about = classifyPublicPageForIsr('/about-us', new URLSearchParams());
    expect(about).toBe('page:static:about-us');

    const hasLiveTools = getLiveTools().length > 0;
    const toolsHub = classifyPublicPageForIsr('/tools', new URLSearchParams());
    expect(toolsHub).toBe(hasLiveTools ? 'page:tools:index' : null);

    const inheritanceTool = getToolBySlug('inheritance');
    const toolDetail = classifyPublicPageForIsr('/tools/inheritance', new URLSearchParams());
    expect(toolDetail).toBe(
      inheritanceTool?.status === 'live'
        ? buildToolPageIsrKey('inheritance')
        : null,
    );

    expect(buildToolPageIsrKey('inheritance')).toBe(
      `page:tools:${hashCacheSegment('inheritance')}`,
    );
    expect(classifyPublicPageForIsr('/tools/non-existent-tool', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/tools/nested/path', new URLSearchParams())).toBeNull();
    expect(isReservedPostSlug('tools')).toBe(true);

    const archiveA = classifyPublicPageForIsr('/articles', new URLSearchParams('category=amlak&page=1'));
    const archiveB = classifyPublicPageForIsr('/articles', new URLSearchParams('category=amlak'));
    expect(archiveA).toBe(archiveB);
    expect(archiveA).toMatch(/^page:articles:/);
  });

  it('resolves trailing-slash 301 redirects and canonical URLs cleanly', () => {
    expect(resolveTrailingSlashRedirect('/', '', {})).toBeNull();
    expect(resolveTrailingSlashRedirect('/admin/', '', {})).toBeNull();
    expect(resolveTrailingSlashRedirect('/about-us/', '', {})).toBe('/about-us');
    expect(resolveTrailingSlashRedirect('/articles/', '?category=amlak&page=2', {})).toBe(
      '/articles?category=amlak&page=2',
    );
    expect(
      resolveTrailingSlashRedirect('/articles/old-slug/', '', {
        '/articles/old-slug': '/new-slug',
      }),
    ).toBe('/new-slug');

    expect(buildCanonicalUrl('https://vakilemali.com/', '/')).toBe('https://vakilemali.com');
    expect(
      buildCanonicalUrl('https://vakilemali.com', '/articles', {
        category: 'amlak',
        page: 2,
        utm_source: undefined,
      }),
    ).toBe('https://vakilemali.com/articles?category=amlak&page=2');

    expect(
      ArchivePostsDtoSchema.safeParse({
        posts: [],
        pagination: { page: 1, limit: 24, total: 0, totalPages: 0 },
        categoryNotFound: true,
      }).success,
    ).toBe(true);

    expect(isValidSingleSegmentSlug('چک-برگشتی')).toBe(true);
    expect(isValidSingleSegmentSlug('articles/check')).toBe(false);
    expect(isReservedPostSlug('About-Us')).toBe(true);
    expect(isSafeRedirectUrl('//evil.com')).toBe(false);
    expect(isSafeRedirectUrl('https://vakilemali.com/articles')).toBe(true);
    expect(isSelfRedirectTarget('check-bounce', '/check-bounce/')).toBe(true);
  });
});
