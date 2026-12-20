import { describe, expect, it } from 'vitest';
import {
  buildPruneAiPromptPayload,
  normalizePruneLookupToken,
  parsePruneInputLines,
  resolveInternalLinkTarget,
} from '~/core/pruneAudit';
import {
  PruneAuditInputSchema,
  PruneAuditResponseDtoSchema,
} from '~/domain/postPrune';
import { extractIncomingLinksForTargets } from '#server/utils/pruneLinks';

describe('core/pruneAudit', () => {
  const siteUrl = 'https://vakilemali.com';

  it('cleans, trims, and deduplicates raw input lines', () => {
    const raw = '\n  ظهرنویسی-چک \r\n\u200Bظهرنویسی-چک\n/p/42\n\n  \n';
    expect(parsePruneInputLines(raw)).toEqual(['ظهرنویسی-چک', '/p/42']);
  });

  it('parses raw Persian slugs, percent-encoded URLs, shortlinks, and bare IDs accurately', () => {
    expect(normalizePruneLookupToken('ظهرنویسی-چک', siteUrl)).toEqual({
      kind: 'slug',
      slug: 'ظهرنویسی-چک',
    });
    expect(
      normalizePruneLookupToken(
        'https://www.vakilemali.com/%D8%B8%D9%87%D8%B1%D9%86%D9%88%DB%8C%D8%B3%DB%8C-%DA%86%DA%A9/?utm=1#toc-0',
        siteUrl,
      ),
    ).toEqual({
      kind: 'slug',
      slug: 'ظهرنویسی-چک',
    });
    expect(normalizePruneLookupToken('/articles/ظهرنویسی-چک/', siteUrl)).toEqual({
      kind: 'slug',
      slug: 'ظهرنویسی-چک',
    });
    expect(normalizePruneLookupToken('https://vakilemali.com/p/42/', siteUrl)).toEqual({
      kind: 'id',
      postId: 42,
    });
    expect(normalizePruneLookupToken('۴۲', siteUrl, { allowBareNumericId: true })).toEqual({
      kind: 'id',
      postId: 42,
    });
    expect(resolveInternalLinkTarget('42', siteUrl)).toBeNull();
  });

  it('ignores external domains, reserved static routes, and non-HTTP schemes', () => {
    expect(resolveInternalLinkTarget('https://example.com/ظهرنویسی-چک', siteUrl)).toBeNull();
    expect(resolveInternalLinkTarget('//evil.com/slug', siteUrl)).toBeNull();
    expect(resolveInternalLinkTarget('/contact', siteUrl)).toBeNull();
    expect(resolveInternalLinkTarget('/about-us', siteUrl)).toBeNull();
    expect(resolveInternalLinkTarget('mailto:test@example.com', siteUrl)).toBeNull();
    expect(resolveInternalLinkTarget('tel:09002450090', siteUrl)).toBeNull();
    expect(resolveInternalLinkTarget('#comments', siteUrl)).toBeNull();
    expect(resolveInternalLinkTarget('javascript:alert(1)', siteUrl)).toBeNull();
  });
});

describe('server/utils/pruneLinks', () => {
  const siteUrl = 'https://vakilemali.com';

  it('extracts raw, encoded, and shortlink incoming links with compact block context', () => {
    const encodedSlug = encodeURIComponent('ظهرنویسی-چک');
    const sourcePosts = [
      {
        id: 1,
        title: 'مقاله اصلی چک',
        slug: 'check-main',
        viewsLast30Days: 120,
        content: `
          <p>مقدمه نامرتبط.</p>
          <p>برای اطلاعات بیشتر <a href="/${encodedSlug}">راهنمای ظهرنویسی</a> را ببینید.</p>
          <ul><li>نکته مهم در <a href="https://vakilemali.com/p/20">این مطلب</a> آمده است.</li></ul>
          <p>لینک بیرونی <a href="https://other.example/ظهرنویسی-چک">خارجی</a> نادیده گرفته می‌شود.</p>
        `,
      },
      {
        id: 20,
        title: 'ظهرنویسی چک',
        slug: 'ظهرنویسی-چک',
        viewsLast30Days: 0,
        content: '<p>خودلینک <a href="/ظهرنویسی-چک">اینجا</a> نباید شمرده شود.</p>',
      },
      {
        id: 30,
        title: 'مقاله دیگر در لیست حذف',
        slug: 'other-pruned',
        viewsLast30Days: 5,
        content: '<p>ارجاع به <a href="/ظهرنویسی-چک/">ظهرنویسی</a>.</p>',
      },
    ];

    const targetIds = new Set([20, 30]);
    const targetIdBySlugLower = new Map([
      ['ظهرنویسی-چک', 20],
      ['other-pruned', 30],
    ]);

    const linksMap = extractIncomingLinksForTargets({
      sourcePosts,
      targetIds,
      targetIdBySlugLower,
      siteUrl,
    });

    const linksTo20 = linksMap.get(20) ?? [];
    expect(linksTo20).toHaveLength(3);
    expect(linksTo20[0]).toMatchObject({
      sourcePostId: 1,
      sourceInTargetList: false,
      anchorText: 'راهنمای ظهرنویسی',
    });
    expect(linksTo20[0]?.contextHtml).toContain('<p>');
    expect(linksTo20[0]?.contextHtml).not.toContain('مقدمه نامرتبط');
    expect(linksTo20[1]).toMatchObject({
      sourcePostId: 1,
      sourceInTargetList: false,
      anchorText: 'این مطلب',
    });
    expect(linksTo20[2]).toMatchObject({
      sourcePostId: 30,
      sourceInTargetList: true,
    });
  });

  it('validates prune audit input/output DTOs and builds AI prompt payload', () => {
    expect(PruneAuditInputSchema.safeParse({ inputs: [] }).success).toBe(false);
    expect(PruneAuditInputSchema.safeParse({ inputs: ['ظهرنویسی-چک'] }).success).toBe(true);

    const sampleReport = {
      generatedAt: '2026-12-20',
      summary: {
        requestedCount: 1,
        matchedCount: 1,
        notFoundCount: 0,
        totalIncomingLinks: 0,
        liveIncomingLinksCount: 0,
      },
      targets: [
        {
          id: 20,
          title: 'ظهرنویسی چک',
          slug: 'ظهرنویسی-چک',
          status: 'published' as const,
          redirectUrl: null,
          metrics: {
            viewsLast30Days: 0,
            viewsLast365Days: 2,
            totalViews: 2,
            engagedReads30Days: 0,
            ctaConversions365Days: 0,
            inquiries365Days: 0,
          },
          incomingLinksCount: 0,
          incomingLinks: [],
        },
      ],
      notFoundInputs: [],
    };

    expect(PruneAuditResponseDtoSchema.safeParse(sampleReport).success).toBe(true);
    const prompt = buildPruneAiPromptPayload(sampleReport);
    expect(prompt).toContain('sourceInTargetList');
    expect(prompt).toContain('ظهرنویسی-چک');
  });
});
