<script setup lang="ts">
import { LogOut, Pen, Plus, ShieldCheck } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    authenticated: boolean;
    editPostId: number | null;
    isLoggingOut: boolean;
    currentPath: string;
    pendingComments?: number;
    newInquiries?: number;
  }>(),
  {
    pendingComments: 0,
    newInquiries: 0,
  },
);

const emit = defineEmits<{
  logout: [];
}>();

const showEditLink = computed(() => props.editPostId !== null && !props.currentPath.startsWith('/admin'));

function getBadgeCount(href: string): number {
  if (href === '/admin/inquiries') return props.newInquiries;
  if (href === '/admin/comments') return props.pendingComments;
  return 0;
}

function isRouteActive(href: string): boolean {
  if (href === '/admin/statistics') {
    return props.currentPath === '/admin/statistics';
  }
  return props.currentPath === href || props.currentPath.startsWith(`${href}/`);
}
</script>

<template>
  <div v-if="authenticated" class="sticky top-0 z-50 h-14 border-b border-shell-dark-elevated bg-shell-dark text-shell-dark-foreground shadow-elevated">
    <nav class="mx-auto flex h-full max-w-7xl items-center justify-between px-3 sm:px-6">
      <div class="flex items-center gap-2 sm:gap-3">
        <div class="hidden items-center gap-2.5 lg:flex">
          <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <ShieldCheck class="h-4 w-4" />
          </div>
          <span class="text-xs font-bold tracking-wide">پنل مدیریت</span>
        </div>

        <NuxtLink
          v-if="showEditLink"
          :to="`/admin/posts/${editPostId}`"
          class="inline-flex items-center gap-1.5 rounded-lg border border-accent/50 bg-accent/15 px-3 py-1.5 text-xs font-bold text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <Pen class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">ویرایش این مقاله</span>
        </NuxtLink>

        <NuxtLink
          to="/admin/posts/new"
          title="نوشته جدید"
          class="inline-flex items-center gap-1 rounded-lg border border-shell-dark-elevated bg-shell-dark-elevated/80 px-2.5 py-1.5 text-xs font-bold text-shell-dark-foreground transition-colors hover:border-accent hover:text-accent"
        >
          <Plus class="h-3.5 w-3.5 text-accent" />
          <span class="hidden md:inline">نوشته جدید</span>
        </NuxtLink>
      </div>

      <div class="flex items-center gap-1 rounded-xl border border-shell-dark-elevated bg-shell-dark-elevated/60 px-2 py-1 sm:gap-1.5">
        <NuxtLink
          v-for="item in ADMIN_NAV_ITEMS"
          :key="item.href"
          :to="item.href"
          :title="item.label"
          class="relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors sm:h-9 sm:w-9"
          :class="
            isRouteActive(item.href)
              ? 'bg-accent text-accent-foreground shadow-card'
              : 'text-shell-dark-muted hover:bg-shell-dark-elevated hover:text-shell-dark-foreground'
          "
        >
          <component :is="item.icon" class="h-4 w-4" />
          <span
            v-if="getBadgeCount(item.href) > 0"
            class="absolute -top-1 -left-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none tabular-nums text-primary-foreground"
          >
            {{ toPersianDigits(getBadgeCount(item.href) > 99 ? '99+' : getBadgeCount(item.href)) }}
          </span>
        </NuxtLink>
      </div>

      <button
        type="button"
        :disabled="isLoggingOut"
        class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-shell-dark-muted transition-colors hover:bg-destructive/15 hover:text-destructive disabled:opacity-50"
        @click="emit('logout')"
      >
        <span class="hidden sm:inline">خروج</span>
        <LogOut class="h-4 w-4" />
      </button>
    </nav>
  </div>
</template>
