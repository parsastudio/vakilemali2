import { describe, expect, it } from 'vitest';
import { classifyPublicPageForIsr, hashCacheSegment } from '#server/utils/isrKeys';

describe('server/utils/isrKeys', () => {
  it('generates distinct collision-free cache keys for Persian UTF-8 slugs', () => {
    const k1 = classifyPublicPageForIsr('/%DA%86%DA%A9-%D8%A8%D8%B1%DA%AF%D8%B4%D8%AA%DB%8C', new URLSearchParams());
    const k2 = classifyPublicPageForIsr('/%D8%B7%D9%84%D8%A7%D9%82-%D8%AA%D9%88%D8%A7%D9%81%D9%82%DB%8C', new URLSearchParams());

    expect(k1?.kind).toBe('post');
    expect(k2?.kind).toBe('post');
    expect(k1?.key).not.toBe(k2?.key);
    expect(k1?.key).toBe(`page:post:${hashCacheSegment('چک-برگشتی')}`);
  });

  it('bypasses admin, login, api, uploads, shortlinks /p/ and random archive sort', () => {
    expect(classifyPublicPageForIsr('/admin/posts', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/login', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/api/posts/home', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/uploads/2026/a.webp', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/sitemap.xml', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/p/123', new URLSearchParams())).toBeNull();
    expect(classifyPublicPageForIsr('/articles', new URLSearchParams('sort=random'))).toBeNull();
  });

  it('caches home, static pages, and non-random archive pages deterministically', () => {
    const home = classifyPublicPageForIsr('/', new URLSearchParams('utm_source=telegram'));
    expect(home?.key).toBe('page:home:index');

    const about = classifyPublicPageForIsr('/about-us', new URLSearchParams());
    expect(about?.key).toBe('page:static:about-us');

    const archiveA = classifyPublicPageForIsr('/articles', new URLSearchParams('category=amlak&page=1'));
    const archiveB = classifyPublicPageForIsr('/articles', new URLSearchParams('category=amlak'));
    expect(archiveA?.key).toBe(archiveB?.key);
    expect(archiveA?.key).toMatch(/^page:articles:/);
  });
});
