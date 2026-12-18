import type { CommentStatus } from '~/domain/commentAdmin';
import { CONTACT_SUBJECT_LABELS, type ContactSubject } from '~/domain/contact';
import type { InquiryStatus, LeadQuality } from '~/domain/contactAdmin';
import type { AdminPostStatus } from '~/domain/postAdmin';
import type { FunnelDays } from '~/domain/stats';

export const POST_STATUS_OPTIONS: ReadonlyArray<{ value: AdminPostStatus; label: string }> = [
  { value: 'published', label: 'منتشر شده' },
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'archived', label: 'بایگانی شده' },
];

export const INQUIRY_STATUS_OPTIONS: ReadonlyArray<{ value: InquiryStatus; label: string }> = [
  { value: 'new', label: 'جدید' },
  { value: 'reviewed', label: 'بررسی‌شده' },
  { value: 'archived', label: 'بایگانی' },
];

export const LEAD_QUALITY_OPTIONS: ReadonlyArray<{ value: LeadQuality; label: string }> = [
  { value: 'unrated', label: 'ارزیابی‌نشده' },
  { value: 'qualified', label: 'لید واقعی (پرونده‌دار)' },
  { value: 'converted', label: 'تبدیل به مشاوره/وکالت' },
  { value: 'low_quality', label: 'بی‌کیفیت / نامرتبط' },
];

export const FUNNEL_DAYS_OPTIONS: ReadonlyArray<{ value: FunnelDays; label: string }> = [
  { value: '7', label: '۷ روز' },
  { value: '14', label: '۱۴ روز' },
  { value: '30', label: '۳۰ روز' },
  { value: '90', label: '۹۰ روز' },
];

export function getInquirySubjectLabel(
  key: string,
  fallback = 'سایر موارد حقوقی',
): string {
  return CONTACT_SUBJECT_LABELS[key as ContactSubject] || fallback;
}

export function buildPostPreviewPath(slug: string, status: AdminPostStatus): string {
  return status === 'published' ? `/${slug}` : `/${slug}?preview=true`;
}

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
