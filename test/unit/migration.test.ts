import { describe, expect, it } from 'vitest';
import {
  escapePgLiteral,
  generatePostgresBackupSql,
  normalizeLegacyContentHtml,
  normalizeThumbnailPath,
  sanitizeLegacyComments,
  sanitizeLegacyPosts,
  sanitizeLegacyPostTerms,
  sanitizeLegacyPostViews,
  sanitizeLegacyTerms,
} from '~/core/migrationSanitizer';

describe('core/migrationSanitizer', () => {
  it('normalizes legacy thumbnail URLs and relative paths', () => {
    expect(normalizeThumbnailPath('https://vakilemali.com/wp-content/uploads/2024/05/check.webp')).toBe(
      '/uploads/2024/05/check.webp',
    );
    expect(normalizeThumbnailPath('2024/05/check.webp')).toBe('/uploads/2024/05/check.webp');
    expect(normalizeThumbnailPath('/uploads/logo.webp')).toBe('/uploads/logo.webp');
    expect(normalizeThumbnailPath('   ')).toBeNull();
  });

  it('normalizes legacy wp-content and absolute upload image URLs inside post HTML content', () => {
    const rawHtml =
      '<p>متن <img src="https://vakilemali.com/wp-content/uploads/2024/05/a.webp" alt="a" /></p>' +
      '<p><img src="https://www.vakilemali.com/uploads/2024/06/b.jpg" /></p>' +
      '<a href="https://vakilemali.com/chek-bargashi">لینک مقاله</a>';

    const cleaned = normalizeLegacyContentHtml(rawHtml);
    expect(cleaned).toContain('src="/uploads/2024/05/a.webp"');
    expect(cleaned).toContain('src="/uploads/2024/06/b.jpg"');
    expect(cleaned).toContain('<p><a href="https://vakilemali.com/chek-bargashi">لینک مقاله</a></p>');
  });

  it('sanitizes posts, deduplicates slugs, and replaces empty redirectUrl with null', () => {
    const posts = sanitizeLegacyPosts(
      [
        {
          id: 10,
          title: 'شکایت چک برگشتی\0',
          slug: 'check-bounce',
          content: '<p>متن</p>',
          excerpt: '',
          thumbnail: 'uploads/a.webp',
          video_link: '',
          redirect_url: '   ',
          status: 'publish',
          type: 'post',
          view_count: 150,
          created_at: '0000-00-00 00:00:00',
          updated_at: null,
        },
        {
          id: 11,
          title: 'شکایت چک برگشتی ۲',
          slug: 'check-bounce',
          content: '<p>متن ۲</p>',
          status: 'archived',
          type: 'page',
          view_count: 0,
          created_at: '2025-01-10T10:00:00.000Z',
          updated_at: '2025-01-11T10:00:00.000Z',
        },
      ],
      '2025-02-01T00:00:00.000Z',
    );

    expect(posts).toHaveLength(2);
    expect(posts[0]?.title).toBe('شکایت چک برگشتی');
    expect(posts[0]?.status).toBe('published');
    expect(posts[0]?.redirectUrl).toBeNull();
    expect(posts[0]?.createdAt).toBe('2025-02-01T00:00:00.000Z');
    expect(posts[1]?.slug).toBe('check-bounce-11');
  });

  it('topologically sorts terms so parents precede children and breaks cycles', () => {
    const terms = sanitizeLegacyTerms([
      { id: 1, name: 'زیرشاخه چک', slug: 'sub-check', parent_id: 2 },
      { id: 2, name: 'دعاوی مالی', slug: 'financial', parent_id: 0 },
      { id: 3, name: 'حلقه ۱', slug: 'cycle-1', parent_id: 4 },
      { id: 4, name: 'حلقه ۲', slug: 'cycle-2', parent_id: 3 },
    ]);

    const idsInOrder = terms.map((t) => t.id);
    expect(idsInOrder.indexOf(2)).toBeLessThan(idsInOrder.indexOf(1));
    expect(terms.find((t) => t.id === 2)?.parentId).toBeNull();
    expect(terms.some((t) => (t.id === 3 || t.id === 4) && t.parentId === null)).toBe(true);
  });

  it('filters orphan comments/postTerms and sorts parent comments first', () => {
    const validPostIds = new Set([10]);
    const validTermIds = new Set([2]);

    const postTerms = sanitizeLegacyPostTerms(
      [
        { post_id: 10, term_id: 2 },
        { post_id: 10, term_id: 2 },
        { post_id: 999, term_id: 2 },
      ],
      validPostIds,
      validTermIds,
    );
    expect(postTerms).toEqual([{ postId: 10, termId: 2 }]);

    const comments = sanitizeLegacyComments(
      [
        {
          id: 50,
          post_id: 10,
          parent_id: 60,
          author_name: 'پاسخ',
          content: 'پاسخ ادمین',
          approved: 1,
          created_at: '2025-01-12T10:00:00.000Z',
        },
        {
          id: 60,
          post_id: 10,
          parent_id: 0,
          author_name: 'کاربر',
          content: 'سوال حقوقی',
          status: 'pending',
          created_at: '2025-01-11T10:00:00.000Z',
        },
        {
          id: 70,
          post_id: 999,
          parent_id: 0,
          author_name: 'یتیم',
          content: 'باید حذف شود',
          status: 'approved',
        },
      ],
      validPostIds,
    );

    expect(comments.map((c) => c.id)).toEqual([60, 50]);
    expect(comments[0]?.parentId).toBeNull();
    expect(comments[0]?.status).toBe('pending');
    expect(comments[1]?.status).toBe('approved');
  });

  it('aggregates duplicate post_views entries and generates transactional PostgreSQL SQL', () => {
    const views = sanitizeLegacyPostViews(
      [
        { post_id: 10, view_date: '2025-05-01', view_count: 5 },
        { post_id: 10, view_date: '2025-05-01', view_count: 7 },
        { post_id: 999, view_date: '2025-05-01', view_count: 3 },
      ],
      new Set([10]),
    );

    expect(views).toEqual([{ postId: 10, viewDate: '2025-05-01', viewCount: 12 }]);
    expect(escapePgLiteral("O'Reilly\0")).toBe("'O''Reilly'");

    const sql = generatePostgresBackupSql(
      {
        posts: [
          {
            id: 10,
            title: "عنوان 'تست'",
            slug: 'test-post',
            content: '<p>سلام</p>',
            excerpt: null,
            thumbnail: '/uploads/a.webp',
            videoLink: null,
            redirectUrl: null,
            status: 'published',
            type: 'post',
            viewCount: 12,
            createdAt: '2025-05-01T00:00:00.000Z',
            updatedAt: '2025-05-01T00:00:00.000Z',
          },
        ],
        terms: [],
        postTerms: [],
        comments: [],
        postViews: views,
      },
      '2025-05-02T00:00:00.000Z',
    );

    expect(sql).toContain('BEGIN;');
    expect(sql).toContain('ALTER TABLE posts DROP COLUMN IF EXISTS approved;');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS page_views');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS cta_events');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS cta_intents');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS search_queries');
    expect(sql).toContain("''تست''");
    expect(sql).toContain("pg_get_serial_sequence('posts', 'id')");
    expect(sql).toContain('COMMIT;');
  });
});
