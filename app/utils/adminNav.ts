import {
  BookText,
  FilePenLine,
  LayoutDashboard,
  ListChecks,
  MailQuestion,
  MessagesSquare,
} from 'lucide-vue-next';

export const ADMIN_NAV_ITEMS = [
  { href: '/admin/statistics', label: 'داشبورد تحلیلی', shortTitle: 'داشبورد', icon: LayoutDashboard },
  { href: '/admin/statistics/list', label: 'گزارش بازدیدها', shortTitle: 'لیست بازدیدها', icon: ListChecks },
  { href: '/admin/posts', label: 'مدیریت نوشته‌ها', shortTitle: 'نوشته‌ها', icon: FilePenLine },
  { href: '/admin/comments', label: 'مدیریت دیدگاه‌ها', shortTitle: 'دیدگاه‌ها', icon: MessagesSquare },
  { href: '/admin/terms', label: 'دسته‌بندی‌ها', shortTitle: 'دسته‌بندی‌ها', icon: BookText },
  { href: '/admin/inquiries', label: 'درخواست‌های مشاوره', shortTitle: 'درخواست‌ها', icon: MailQuestion },
] as const;
