<script setup lang="ts">
import { ExternalLink, LogOut, Menu, Plus, RotateCcw, ShieldCheck, X } from 'lucide-vue-next';

const route = useRoute();
const { logout, isSubmitting } = useAuth();
const confirmDialog = useAdminConfirm();
const toast = useAdminToast();
const { adminRequest } = useAdminApi();
const { badges, fetchBadges } = useAdminBadges();
const isMobileNavOpen = ref(false);
const isClearingCache = ref(false);

async function handleClearIsrCache(): Promise<void> {
  if (isClearingCache.value) return;
  isClearingCache.value = true;
  try {
    const res = await adminRequest<{ message: string }>('/api/admin/cache/clear', {
      method: 'POST',
    });
    toast.success(res.message);
  } catch {
    toast.error('خطا در پاکسازی کش سایت.');
  } finally {
    isClearingCache.value = false;
  }
}

await useAsyncData('admin-badges-init', async () => {
  await fetchBadges(true);
  return true;
});

function getNavBadgeCount(href: string): number {
  if (href === '/admin/comments') return badges.value.pendingComments;
  if (href === '/admin/inquiries') return badges.value.newInquiries;
  return 0;
}

function isRouteActive(href: string): boolean {
  if (href === '/admin/statistics') {
    return route.path === '/admin/statistics';
  }
  return route.path === href || route.path.startsWith(`${href}/`);
}

watch(
  () => route.fullPath,
  () => {
    isMobileNavOpen.value = false;
  },
);
</script>

<template>
  <div class="flex min-h-screen bg-background text-foreground">
    <aside class="hidden w-64 shrink-0 flex-col border-l border-shell-dark-elevated bg-shell-dark text-shell-dark-foreground lg:flex">
      <div class="flex h-16 items-center gap-3 border-b border-shell-dark-elevated px-5">
        <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
          <ShieldCheck class="h-5 w-5" />
        </div>
        <div>
          <p class="text-sm font-bold">پنل مدیریت</p>
          <p class="text-[11px] text-shell-dark-muted">موسسه حقوقی وکیل مالی</p>
        </div>
      </div>

      <div class="px-4 pt-4">
        <NuxtLink
          to="/admin/posts/new"
          class="flex items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/15 px-3.5 py-2.5 text-xs font-bold text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <Plus class="h-4 w-4" />
          <span>نوشته جدید</span>
        </NuxtLink>
      </div>

      <nav class="flex-1 space-y-5 overflow-y-auto p-4">
        <div v-for="group in ADMIN_NAV_GROUPS" :key="group.id" class="space-y-1.5">
          <p class="px-2 text-[11px] font-bold text-shell-dark-muted/70">
            {{ group.label }}
          </p>
          <NuxtLink
            v-for="item in group.items"
            :key="item.href"
            :to="item.href"
            class="flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors"
            :class="
              isRouteActive(item.href)
                ? 'bg-accent text-accent-foreground shadow-card'
                : 'text-shell-dark-muted hover:bg-shell-dark-elevated hover:text-shell-dark-foreground'
            "
          >
            <span class="flex min-w-0 items-center gap-3">
              <component :is="item.icon" class="h-4 w-4 shrink-0" />
              <span class="truncate">{{ item.label }}</span>
            </span>
            <span
              v-if="getNavBadgeCount(item.href) > 0"
              class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
              :class="
                isRouteActive(item.href)
                  ? 'bg-shell-dark text-shell-dark-foreground'
                  : 'bg-accent/20 text-accent'
              "
            >
              {{ toPersianDigits(getNavBadgeCount(item.href)) }}
            </span>
          </NuxtLink>
        </div>
      </nav>

      <div class="space-y-2 border-t border-shell-dark-elevated p-4">
        <button
          type="button"
          :disabled="isClearingCache"
          class="flex w-full items-center justify-between rounded-xl border border-shell-dark-elevated px-3.5 py-2.5 text-xs font-bold text-shell-dark-muted transition-colors hover:text-shell-dark-foreground disabled:opacity-50"
          @click="handleClearIsrCache"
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
          :disabled="isSubmitting"
          class="flex w-full items-center justify-between rounded-xl bg-destructive/15 px-3.5 py-2.5 text-xs font-bold text-destructive transition-colors hover:bg-destructive hover:text-primary-foreground disabled:opacity-50"
          @click="logout"
        >
          <span>خروج از حساب</span>
          <LogOut class="h-4 w-4" />
        </button>
      </div>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <header class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface px-4 shadow-card lg:hidden">
        <button
          type="button"
          aria-label="منوی مدیریت"
          class="rounded-xl border border-border p-2 text-primary"
          @click="isMobileNavOpen = true"
        >
          <Menu class="h-5 w-5" />
        </button>

        <span class="text-sm font-bold text-primary">پنل مدیریت وکیل مالی</span>

        <NuxtLink to="/" aria-label="مشاهده سایت" class="rounded-xl border border-border p-2 text-primary">
          <ExternalLink class="h-5 w-5" />
        </NuxtLink>
      </header>

      <div
        v-if="isMobileNavOpen"
        class="fixed inset-0 z-50 flex bg-shell-dark/60 backdrop-blur-sm lg:hidden"
        @click="isMobileNavOpen = false"
      >
        <aside class="flex h-full w-72 flex-col bg-shell-dark p-4 text-shell-dark-foreground" @click.stop>
          <div class="mb-6 flex items-center justify-between border-b border-shell-dark-elevated pb-4">
            <span class="font-bold">منوی مدیریت</span>
            <button type="button" class="rounded-lg p-1 text-shell-dark-muted" @click="isMobileNavOpen = false">
              <X class="h-5 w-5" />
            </button>
          </div>

          <div class="mb-4">
            <NuxtLink
              to="/admin/posts/new"
              class="flex items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/15 px-3.5 py-2.5 text-xs font-bold text-accent"
            >
              <Plus class="h-4 w-4" />
              <span>نوشته جدید</span>
            </NuxtLink>
          </div>

          <nav class="flex-1 space-y-4 overflow-y-auto">
            <div v-for="group in ADMIN_NAV_GROUPS" :key="group.id" class="space-y-1">
              <p class="px-2 text-[11px] font-bold text-shell-dark-muted/70">
                {{ group.label }}
              </p>
              <NuxtLink
                v-for="item in group.items"
                :key="item.href"
                :to="item.href"
                class="flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold"
                :class="
                  isRouteActive(item.href)
                    ? 'bg-accent text-accent-foreground'
                    : 'text-shell-dark-muted hover:bg-shell-dark-elevated'
                "
              >
                <span class="flex min-w-0 items-center gap-3">
                  <component :is="item.icon" class="h-4 w-4" />
                  <span class="truncate">{{ item.label }}</span>
                </span>
                <span
                  v-if="getNavBadgeCount(item.href) > 0"
                  class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums"
                  :class="
                    isRouteActive(item.href)
                      ? 'bg-shell-dark text-shell-dark-foreground'
                      : 'bg-accent/20 text-accent'
                  "
                >
                  {{ toPersianDigits(getNavBadgeCount(item.href)) }}
                </span>
              </NuxtLink>
            </div>
          </nav>

          <div class="space-y-2 border-t border-shell-dark-elevated pt-4">
            <button
              type="button"
              :disabled="isClearingCache"
              class="flex w-full items-center justify-between rounded-xl border border-shell-dark-elevated px-3.5 py-2.5 text-xs font-bold text-shell-dark-muted transition-colors hover:text-shell-dark-foreground disabled:opacity-50"
              @click="handleClearIsrCache"
            >
              <span>{{ isClearingCache ? 'در حال پاکسازی...' : 'پاکسازی کش سایت' }}</span>
              <RotateCcw class="h-4 w-4" :class="isClearingCache ? 'animate-spin' : ''" />
            </button>

            <NuxtLink
              to="/"
              class="flex items-center justify-between rounded-xl border border-shell-dark-elevated px-3.5 py-2.5 text-xs font-bold text-shell-dark-muted"
            >
              <span>مشاهده وب‌سایت</span>
              <ExternalLink class="h-4 w-4" />
            </NuxtLink>

            <button
              type="button"
              :disabled="isSubmitting"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-destructive px-4 py-3 text-sm font-bold text-primary-foreground"
              @click="logout"
            >
              <LogOut class="h-4 w-4" />
              <span>خروج</span>
            </button>
          </div>
        </aside>
      </div>

      <AdminToastHost />
      <AdminConfirmModal
        :is-open="confirmDialog.state.value.isOpen"
        :title="confirmDialog.state.value.title"
        :message="confirmDialog.state.value.message"
        :confirm-label="confirmDialog.state.value.confirmLabel"
        :cancel-label="confirmDialog.state.value.cancelLabel"
        :tone="confirmDialog.state.value.tone"
        @confirm="confirmDialog.confirm"
        @cancel="confirmDialog.cancel"
      />

      <main class="flex-1 p-4 md:p-8">
        <NuxtErrorBoundary>
          <slot />
          <template #error="{ error, clearError }">
            <div class="mx-auto max-w-xl py-12">
              <UiAppErrorState :message="error.message" @retry="clearError" />
            </div>
          </template>
        </NuxtErrorBoundary>
      </main>
    </div>
  </div>
</template>
