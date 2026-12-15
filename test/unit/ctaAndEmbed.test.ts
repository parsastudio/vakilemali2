import { describe, expect, it } from 'vitest';
import {
  getCategoryCtaCopy,
  LEGAL_SERVICES,
  OFFICE_FAQS,
  OFFICE_PROCESS_STEPS,
} from '~/core/ctaContent';
import { parseVideoEmbedDescriptor } from '~/core/videoEmbed';

describe('core/videoEmbed', () => {
  it('parses Aparat script embed safely', () => {
    const html = '<div id="aparat-99"><script type="text/javascript" src="https://www.aparat.com/embed/abc123?data[rnddiv]=aparat-99"></script></div>';
    expect(parseVideoEmbedDescriptor(html)).toEqual({
      kind: 'script',
      containerId: 'aparat-99',
      src: 'https://www.aparat.com/embed/abc123?data[rnddiv]=aparat-99',
    });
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
});
