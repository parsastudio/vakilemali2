<script setup lang="ts">
import { CheckCircle2, ShieldAlert, X } from 'lucide-vue-next';
import type { AdminToastItem } from '~/composables/useAdminToast';

const { toasts, dismiss } = useAdminToast();

function handleAction(item: AdminToastItem): void {
  item.action?.onClick();
  dismiss(item.id);
}
</script>

<template>
  <Teleport to="body">
    <div class="fixed bottom-5 left-5 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      <div
        v-for="item in toasts"
        :key="item.id"
        role="status"
        class="flex items-start gap-3 rounded-xl border p-4 shadow-elevated transition-all"
        :class="
          item.type === 'success'
            ? 'border-success-border bg-success-surface text-success'
            : 'border-destructive-border bg-destructive-surface text-destructive'
        "
      >
        <CheckCircle2 v-if="item.type === 'success'" class="mt-0.5 h-5 w-5 shrink-0" />
        <ShieldAlert v-else class="mt-0.5 h-5 w-5 shrink-0" />

        <p class="flex-1 text-sm font-bold leading-relaxed">{{ item.message }}</p>

        <button
          v-if="item.action"
          type="button"
          class="shrink-0 rounded-lg border border-current/25 bg-surface px-2.5 py-1 text-xs font-bold shadow-card transition-opacity hover:opacity-90"
          @click="handleAction(item)"
        >
          {{ item.action.label }}
        </button>

        <button
          type="button"
          aria-label="بستن پیام"
          class="rounded-md p-0.5 opacity-70 hover:opacity-100"
          @click="dismiss(item.id)"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </div>
  </Teleport>
</template>
