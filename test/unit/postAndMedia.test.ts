import { describe, expect, it } from 'vitest';
import {
  hasContentTextChanged,
  hasPostChanged,
  type ComparablePostState,
} from '~/core/postDirtyCheck';
import { MediaFileDtoSchema } from '~/domain/media';
import path from 'node:path';
import {
  detectImageFormatFromBuffer,
  getImageMimeTypeForPath,
  normalizeMediaRefPath,
  resolveSafeSubpath,
} from '#server/utils/media';

describe('core/postDirtyCheck', () => {
  const basePost: ComparablePostState = {
    title: 'چک برگشتی',
    slug: 'check-bounce',
    content: '<p>متن کامل</p>',
    excerpt: 'خلاصه سئو',
    thumbnail: '/uploads/a.webp',
    status: 'published',
    videoLink: null,
    redirectUrl: null,
    categoryIds: [3, 1],
  };

  it('returns false when scalar values and category set are identical regardless of order', () => {
    expect(
      hasPostChanged(basePost, {
        title: ' چک برگشتی ',
        slug: 'check-bounce',
        content: '<p>متن کامل</p>',
        excerpt: 'خلاصه سئو',
        thumbnail: '/uploads/a.webp',
        status: 'published',
        videoLink: null,
        redirectUrl: null,
        categoryIds: [1, 3, 1],
        ctaMode: 'auto',
        ctaOverride: null,
      }),
    ).toBe(false);
  });

  it('returns true when categories, scalar fields, or CTA fields change', () => {
    expect(
      hasPostChanged(basePost, {
        ...basePost,
        categoryIds: [1, 2],
        ctaMode: 'auto',
        ctaOverride: null,
      }),
    ).toBe(true);

    expect(
      hasPostChanged(basePost, {
        ...basePost,
        status: 'draft',
        ctaMode: 'auto',
        ctaOverride: null,
      }),
    ).toBe(true);

    expect(
      hasPostChanged(basePost, {
        ...basePost,
        ctaMode: 'early_stage',
        ctaOverride: null,
      }),
    ).toBe(true);

    expect(
      hasPostChanged(basePost, {
        ...basePost,
        ctaMode: 'auto',
        ctaOverride: { hook: 'تیتر جدید' },
      }),
    ).toBe(true);
  });

  it('ignores markup, attribute, whitespace, and media-tag formatting changes in content text check', () => {
    const before = '<p>سلام&nbsp;<strong>دنیا</strong></p><p><img src="/uploads/old.webp" alt="قدیمی"></p><p></p>';
    const after = '<div>سلام <b>دنیا</b></div>\n<p><a href="https://vakilemali.com/new"></a>\u200B<img src="/uploads/new.webp" alt="جدید"></p>';
    expect(hasContentTextChanged(before, after)).toBe(false);

    const listBefore = '<p>مورد اول</p><p>مورد دوم</p>';
    const listAfter = '<ul><li>مورد اول</li><li>مورد دوم</li></ul>';
    expect(hasContentTextChanged(listBefore, listAfter)).toBe(false);

    const longPrefix = `<p>${'محتوای حقوقی '.repeat(40)}</p>`;
    expect(hasContentTextChanged(`${longPrefix}<p>مبلغ دیه ۱۴۰۴</p>`, `${longPrefix}<p>مبلغ دیه ۱۴۰۵</p>`)).toBe(true);
    expect(hasContentTextChanged('<p>متن اصلی مقاله</p>', '<p>متن اصلی مقاله</p><p>پاراگراف جدید</p>')).toBe(true);
  });
});

describe('server/utils/media magic bytes', () => {
  it('detects JPEG, PNG, GIF and WebP signatures and rejects fake files', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const gif = Buffer.from('GIF89a000000', 'ascii');
    const webp = Buffer.from('RIFF0000WEBP', 'ascii');
    const fakeSvg = Buffer.from('<svg onload=alert(1)>', 'utf8');

    expect(detectImageFormatFromBuffer(jpeg)).toBe('jpeg');
    expect(detectImageFormatFromBuffer(png)).toBe('png');
    expect(detectImageFormatFromBuffer(gif)).toBe('gif');
    expect(detectImageFormatFromBuffer(webp)).toBe('webp');
    expect(detectImageFormatFromBuffer(fakeSvg)).toBeNull();
  });

  it('prevents path traversal and validates image mime extensions', () => {
    const root = path.resolve('/app/storage/uploads');
    expect(resolveSafeSubpath(root, '2026/11/photo.webp')).toBe(
      path.resolve('/app/storage/uploads/2026/11/photo.webp'),
    );
    expect(resolveSafeSubpath(root, '../../etc/passwd')).toBeNull();
    expect(resolveSafeSubpath(root, '../secret.png')).toBeNull();

    expect(getImageMimeTypeForPath('2026/11/photo.webp')).toBe('image/webp');
    expect(getImageMimeTypeForPath('evil.svg')).toBeNull();

    expect(normalizeMediaRefPath('/uploads/2026/11/photo.webp')).toBe('2026/11/photo.webp');
    expect(normalizeMediaRefPath('https://vakilemali.com/uploads/2026/11/photo.webp?v=1')).toBe(
      '2026/11/photo.webp',
    );
    expect(normalizeMediaRefPath('/wp-content/uploads/2024/05/%D8%AA%D8%B3%D8%AA.webp')).toBe(
      '2024/05/تست.webp',
    );

    expect(
      MediaFileDtoSchema.safeParse({
        url: '/uploads/2026/11/photo.webp',
        relativePath: '2026/11/photo.webp',
        name: 'photo.webp',
        sizeBytes: 24500,
        isUsed: false,
      }).success,
    ).toBe(true);
  });
});
