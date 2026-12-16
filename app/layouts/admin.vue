<script setup lang="ts">
import { ExternalLink, Menu, ShieldCheck, X } from 'lucide-vue-next';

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

      <AdminSidebarNav
        :current-path="route.path"
        :pending-comments="badges.pendingComments"
        :new-inquiries="badges.newInquiries"
        :is-clearing-cache="isClearingCache"
        :is-logging-out="isSubmitting"
        @clear-cache="handleClearIsrCache"
        @logout="logout"
      />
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

          <AdminSidebarNav
            mobile
            :current-path="route.path"
            :pending-comments="badges.pendingComments"
            :new-inquiries="badges.newInquiries"
            :is-clearing-cache="isClearingCache"
            :is-logging-out="isSubmitting"
            @clear-cache="handleClearIsrCache"
            @logout="logout"
          />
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
