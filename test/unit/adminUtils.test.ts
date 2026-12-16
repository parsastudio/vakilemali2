import { describe, expect, it } from 'vitest';
import { computeShiftRangeSelection } from '~/core/shiftSelect';
import {
  AdminCommentsQuerySchema,
  EditCommentInputSchema,
  ReplyCommentInputSchema,
} from '~/domain/commentAdmin';
import { AdminInquiriesQuerySchema, AdminInquiriesSummaryDtoSchema } from '~/domain/contactAdmin';
import { AdminPostListItemDtoSchema, AdminPostsQuerySchema } from '~/domain/postAdmin';
import { UpsertTermInputSchema } from '~/domain/termAdmin';

describe('core/shiftSelect', () => {
  const ordered = [10, 20, 30, 40, 50];

  it('toggles single items without shift key', () => {
    const r1 = computeShiftRangeSelection(ordered, [], null, 20, false);
    expect(r1.nextSelected).toEqual([20]);
    expect(r1.nextLastId).toBe(20);

    const r2 = computeShiftRangeSelection(ordered, r1.nextSelected, r1.nextLastId, 20, false);
    expect(r2.nextSelected).toEqual([]);
  });

  it('selects inclusive range when shift key is pressed', () => {
    const r1 = computeShiftRangeSelection(ordered, [], null, 40, false);
    const r2 = computeShiftRangeSelection(ordered, r1.nextSelected, r1.nextLastId, 20, true);
    expect(r2.nextSelected.sort((a, b) => a - b)).toEqual([20, 30, 40]);
  });
});

describe('domain/commentAdmin & termAdmin', () => {
  it('validates comment edit and reply payloads cleanly', () => {
    const edited = EditCommentInputSchema.parse({
      authorName: 'کاربر آزمایشی',
      authorEmail: '',
      content: 'متن ویرایش‌شده',
    });
    expect(edited.authorEmail).toBeNull();

    expect(
      ReplyCommentInputSchema.safeParse({
        parentId: 5,
        postId: 12,
        authorName: 'مرضیه توانگر',
        authorEmail: null,
        content: 'پاسخ حقوقی ثبت شد.',
      }).success,
    ).toBe(true);
  });

  it('validates term upsert payload cleanly', () => {
    const term = UpsertTermInputSchema.parse({
      name: 'چک برگشتی',
      slug: 'chek-bargashi',
      parentId: null,
    });
    expect(term.parentId).toBeNull();
  });

  it('validates admin post filters and inquiry CRM schemas', () => {
    const postQuery = AdminPostsQuerySchema.parse({
      categoryId: '5',
      sort: 'views_desc',
    });
    expect(postQuery.categoryId).toBe(5);
    expect(postQuery.sort).toBe('views_desc');

    expect(
      AdminPostListItemDtoSchema.safeParse({
        id: 1,
        title: 'مقاله تست',
        slug: 'test-post',
        status: 'published',
        viewCount: 100,
        createdAt: '2026-01-01T00:00:00.000Z',
        categoryNames: ['چک'],
        categoryIds: [1],
        hasRedirect: true,
      }).success,
    ).toBe(true);

    const inquiryQuery = AdminInquiriesQuerySchema.parse({
      subject: 'check',
      q: '۰۹۱۲',
    });
    expect(inquiryQuery.subject).toBe('check');
    expect(inquiryQuery.q).toBe('0912');

    const commentQuery = AdminCommentsQuerySchema.parse({
      status: 'pending',
      q: '  چک صیادی  ',
    });
    expect(commentQuery.status).toBe('pending');
    expect(commentQuery.q).toBe('چک صیادی');

    expect(
      AdminInquiriesSummaryDtoSchema.safeParse({
        all: 10,
        new: 3,
        reviewed: 5,
        archived: 2,
        unrated: 4,
        qualified: 3,
        converted: 2,
      }).success,
    ).toBe(true);
  });
});
