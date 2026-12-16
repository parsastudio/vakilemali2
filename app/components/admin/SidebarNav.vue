<script setup lang="ts">
import { ExternalLink, LogOut, Plus, RotateCcw } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    currentPath: string;
    pendingComments: number;
    newInquiries: number;
    isClearingCache: boolean;
    isLoggingOut: boolean;
    mobile?: boolean;
  }>(),
  {
    mobile: false,
  },
);

const emit = defineEmits<{
  clearCache: [];
  logout: [];
}>();

function getBadgeCount(href: string): number {
  if (href === '/admin/comments') return props.pendingComments;
  if (href === '/admin/inquiries') return props.newInquiries;
  return 0;
}
</script>

<template>
  <div :class="mobile ? 'mb-4' : 'px-4 pt-4'">
    <NuxtLink
      to="/admin/posts/new"
      class="flex items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/15 px-3.5 py-2.5 text-xs font-bold text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
    >
      <Plus class="h-4 w-4" />
      <span>نوشته جدید</span>
    </NuxtLink>
  </div>

  <nav
    class="flex-1 overflow-y-auto"
    :class="mobile ? 'space-y-4' : 'space-y-5 p-4'"
  >
    <div
      v-for="group in ADMIN_NAV_GROUPS"
      :key="group.id"
      :class="mobile ? 'space-y-1' : 'space-y-1.5'"
    >
      <p class="px-2 text-[11px] font-bold text-shell-dark-muted/70">
        {{ group.label }}
      </p>
      <NuxtLink
        v-for="item in group.items"
        :key="item.href"
        :to="item.href"
        class="flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors"
        :class="
          isAdminRouteActive(currentPath, item.href)
            ? 'bg-accent text-accent-foreground shadow-card'
            : 'text-shell-dark-muted hover:bg-shell-dark-elevated hover:text-shell-dark-foreground'
        "
      >
        <span class="flex min-w-0 items-center gap-3">
          <component :is="item.icon" class="h-4 w-4 shrink-0" />
          <span class="truncate">{{ item.label }}</span>
        </span>
        <span
          v-if="getBadgeCount(item.href) > 0"
          class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
          :class="
            isAdminRouteActive(currentPath, item.href)
              ? 'bg-shell-dark text-shell-dark-foreground'
              : 'bg-accent/20 text-accent'
          "
        >
          {{ toPersianDigits(getBadgeCount(item.href)) }}
        </span>
      </NuxtLink>
    </div>
  </nav>

  <div
    class="space-y-2 border-t border-shell-dark-elevated"
    :class="mobile ? 'pt-4' : 'p-4'"
  >
    <button
      type="button"
      :disabled="isClearingCache"
      class="flex w-full items-center justify-between rounded-xl border border-shell-dark-elevated px-3.5 py-2.5 text-xs font-bold text-shell-dark-muted transition-colors hover:text-shell-dark-foreground disabled:opacity-50"
      @click="emit('clearCache')"
    >
      <span>{{ isClearingCache ? 'در حال پاکسازی...' : 'پاکسازی کش سایت' }}</span>
      <RotateCcw class="h-4 w-4" :class="isClearingCache ? 'animate-spin' : ''" />
    </button>

    <NuxtLink
      to="/"
      class="flex items-center justify-between rounded-xl border border-shell-dark-elevated px-3.5 py-2.5 text-xs font-bold text-shell-dark-muted transition-colors hover:text-shell-dark-foreground"
    >
      <span>مشاهده وب‌سایت</span>
      <ExternalLink class="h-4 w-4" />
    </NuxtLink>

    <button
      type="button"
      :disabled="isLoggingOut"
      class="flex w-full items-center justify-between rounded-xl bg-destructive/15 px-3.5 py-2.5 text-xs font-bold text-destructive transition-colors hover:bg-destructive hover:text-primary-foreground disabled:opacity-50"
      @click="emit('logout')"
    >
      <span>خروج از حساب</span>
      <LogOut class="h-4 w-4" />
    </button>
  </div>
</template>
