import type { CommentStatus } from '~/domain/commentAdmin';
import type { AdminPostStatus } from '~/domain/postAdmin';

export const POST_STATUS_OPTIONS: ReadonlyArray<{ value: AdminPostStatus; label: string }> = [
  { value: 'published', label: 'منتشر شده' },
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'archived', label: 'بایگانی شده' },
];

export const POST_STATUS_META: Record<AdminPostStatus, { label: string; classes: string }> = {
  published: {
    label: 'منتشر شده',
    classes: 'bg-success-surface text-success border-success-border',
  },
  draft: {
    label: 'پیش‌نویس',
    classes: 'bg-warning-surface text-warning border-warning-border',
  },
  archived: {
    label: 'بایگانی',
    classes: 'bg-surface-subtle text-muted-foreground border-border',
  },
};

export const COMMENT_STATUS_META: Record<CommentStatus, { label: string; classes: string }> = {
  approved: {
    label: 'تایید شده',
    classes: 'bg-success-surface text-success border-success-border',
  },
  pending: {
    label: 'در انتظار',
    classes: 'bg-warning-surface text-warning border-warning-border',
  },
  spam: {
    label: 'اسپم',
    classes: 'bg-destructive-surface text-destructive border-destructive-border',
  },
};
