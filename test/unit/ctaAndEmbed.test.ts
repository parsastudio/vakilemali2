import { describe, expect, it } from 'vitest';
import {
  buildWhatsappHref,
  getCategoryCtaCopy,
  LEGAL_SERVICES,
  OFFICE_FAQS,
  OFFICE_PROCESS_STEPS,
  resolveArticleCtaCopy,
  resolveTermCtaSource,
  STAR_ARTICLE_CTA_PRESETS,
} from '~/core/ctaContent';
import { CtaConfigSchema, NullableCtaConfigSchema } from '~/domain/cta';
import { extractAparatWatchUrl, parseVideoEmbedDescriptor } from '~/core/videoEmbed';

describe('core/videoEmbed', () => {
  it('parses Aparat script embed safely', () => {
    const html = '<div id="aparat-99"><script type="text/javascript" src="https://www.aparat.com/embed/abc123?data[rnddiv]=aparat-99"></script></div>';
    expect(parseVideoEmbedDescriptor(html)).toEqual({
      kind: 'script',
      containerId: 'aparat-99',
      src: 'https://www.aparat.com/embed/abc123?data[rnddiv]=aparat-99',
    });
    expect(extractAparatWatchUrl('https://www.aparat.com/embed/abc123?data[rnddiv]=aparat-99')).toBe(
      'https://www.aparat.com/v/abc123',
    );
  });

  it('parses Aparat iframe embed and extracts direct watch URL', () => {
    const html = '<div class="h_iframe-aparat_embed_frame"><span style="display: block;padding-top: 57%"></span><iframe src="https://www.aparat.com/video/video/embed/videohash/pkm37z5/vt/frame" allowFullScreen="true"></iframe></div>';
    expect(parseVideoEmbedDescriptor(html)).toEqual({
      kind: 'iframe',
      src: 'https://www.aparat.com/video/video/embed/videohash/pkm37z5/vt/frame',
    });
    expect(
      extractAparatWatchUrl('https://www.aparat.com/video/video/embed/videohash/pkm37z5/vt/frame'),
    ).toBe('https://www.aparat.com/v/pkm37z5');
  });

  it('rejects non-Aparat script embeds', () => {
    const evil = '<div id="x"><script src="https://evil.example/payload.js"></script></div>';
    expect(parseVideoEmbedDescriptor(evil)).toBeNull();
  });
});

describe('core/ctaContent', () => {
  it('provides copy for all 9 legal services and safe fallback', () => {
    expect(LEGAL_SERVICES).toHaveLength(9);
    for (const service of LEGAL_SERVICES) {
      const copy = getCategoryCtaCopy(service.slug);
      expect(copy.title.length).toBeGreaterThan(5);
      expect(copy.floatingHook.length).toBeGreaterThan(5);
      expect(service.immediateAction.length).toBeGreaterThan(10);
      expect(service.requiredDocs.length).toBeGreaterThanOrEqual(3);
    }
    expect(OFFICE_PROCESS_STEPS).toHaveLength(3);
    expect(OFFICE_FAQS.length).toBeGreaterThanOrEqual(4);
    expect(getCategoryCtaCopy('non-existent-slug')).toEqual(getCategoryCtaCopy('default'));
  });

  it('resolves hierarchical term CTA config and post overrides cleanly', () => {
    const terms = [
      { id: 1, slug: 'chek-bargashi', parentId: null, ctaConfig: { hook: 'چک صیادی تخصصی' } },
      { id: 2, slug: 'chek-sayadi', parentId: 1, ctaConfig: { title: 'تیتر زیرشاخه چک صیادی' } },
    ];

    const resolvedSource = resolveTermCtaSource([terms[1]!], terms);
    expect(resolvedSource.ctaCategorySlug).toBe('chek-bargashi');
    expect(resolvedSource.categoryCtaConfig).toEqual({
      hook: 'چک صیادی تخصصی',
      title: 'تیتر زیرشاخه چک صیادی',
    });

    const finalAuto = resolveArticleCtaCopy({
      ctaMode: 'auto',
      categorySlug: resolvedSource.ctaCategorySlug,
      categoryCtaConfig: resolvedSource.categoryCtaConfig,
      ctaOverride: { hook: 'ابطال چک تضمینی' },
      articleTitle: 'ابطال چک تضمین شده',
    });
    expect(finalAuto.hook).toBe('ابطال چک تضمینی');
    expect(finalAuto.title).toBe('تیتر زیرشاخه چک صیادی');

    const finalGeneral = resolveArticleCtaCopy({
      ctaMode: 'general',
      categorySlug: 'jarayem',
    });
    expect(finalGeneral.title).toContain('چک');

    expect(buildWhatsappHref('09002450090')).toBe('https://wa.me/989002450090');
    expect(
      NullableCtaConfigSchema.parse({
        hook: 'متن تست',
        whatsappText: 'پیام قدیمی',
      }),
    ).toEqual({ hook: 'متن تست' });

    expect(STAR_ARTICLE_CTA_PRESETS).toHaveLength(5);
    for (const preset of STAR_ARTICLE_CTA_PRESETS) {
      expect(CtaConfigSchema.safeParse(preset.config).success).toBe(true);
    }
  });
});
