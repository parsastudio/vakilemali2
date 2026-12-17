import {
  BookText,
  FilePenLine,
  Filter,
  LayoutDashboard,
  ListChecks,
  MailQuestion,
  MessagesSquare,
} from 'lucide-vue-next';

export const ADMIN_NAV_GROUPS = [
  {
    id: 'workspace',
    label: 'میز کار و ورودی‌ها',
    items: [
      { href: '/admin/statistics', label: 'داشبورد تحلیلی', icon: LayoutDashboard },
      { href: '/admin/inquiries', label: 'درخواست‌های مشاوره', icon: MailQuestion },
      { href: '/admin/comments', label: 'مدیریت دیدگاه‌ها', icon: MessagesSquare },
    ],
  },
  {
    id: 'content',
    label: 'محتوا و ساختار',
    items: [
      { href: '/admin/posts', label: 'مدیریت نوشته‌ها', icon: FilePenLine },
      { href: '/admin/terms', label: 'دسته‌بندی‌ها', icon: BookText },
    ],
  },
  {
    id: 'analytics',
    label: 'گزارش‌های تحلیلی',
    items: [
      { href: '/admin/statistics/funnel', label: 'قیف جذب و جستجو', icon: Filter },
      { href: '/admin/statistics/list', label: 'گزارش بازدیدها', icon: ListChecks },
    ],
  },
] as const;

export const ADMIN_NAV_ITEMS = [
  ...ADMIN_NAV_GROUPS[0].items,
  ...ADMIN_NAV_GROUPS[1].items,
  ...ADMIN_NAV_GROUPS[2].items,
] as const;

export function isAdminRouteActive(currentPath: string, href: string): boolean {
  if (href === '/admin/statistics') {
    return currentPath === '/admin/statistics';
  }
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

export function getAdminNavBadgeCount(
  href: string,
  badges: { pendingComments: number; newInquiries: number },
): number {
  if (href === '/admin/inquiries') return badges.newInquiries;
  if (href === '/admin/comments') return badges.pendingComments;
  return 0;
}
