import {
  BookText,
  FilePenLine,
  Filter,
  LayoutDashboard,
  ListChecks,
  MailQuestion,
  MessagesSquare,
} from 'lucide-vue-next';

export const ADMIN_NAV_ITEMS = [
  { href: '/admin/statistics', label: 'داشبورد تحلیلی', icon: LayoutDashboard },
  { href: '/admin/statistics/funnel', label: 'قیف جذب و جستجو', icon: Filter },
  { href: '/admin/statistics/list', label: 'گزارش بازدیدها', icon: ListChecks },
  { href: '/admin/posts', label: 'مدیریت نوشته‌ها', icon: FilePenLine },
  { href: '/admin/comments', label: 'مدیریت دیدگاه‌ها', icon: MessagesSquare },
  { href: '/admin/terms', label: 'دسته‌بندی‌ها', icon: BookText },
  { href: '/admin/inquiries', label: 'درخواست‌های مشاوره', icon: MailQuestion },
] as const;
