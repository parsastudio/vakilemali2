<script setup lang="ts">
import { CheckCircle2, Info, ShieldAlert, X } from 'lucide-vue-next';

const { toasts, dismiss } = useAdminToast();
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
            : item.type === 'error'
              ? 'border-destructive-border bg-destructive-surface text-destructive'
              : 'border-border bg-surface text-foreground'
        "
      >
        <CheckCircle2 v-if="item.type === 'success'" class="mt-0.5 h-5 w-5 shrink-0" />
        <ShieldAlert v-else-if="item.type === 'error'" class="mt-0.5 h-5 w-5 shrink-0" />
        <Info v-else class="mt-0.5 h-5 w-5 shrink-0 text-primary" />

        <p class="flex-1 text-sm font-bold leading-relaxed">{{ item.message }}</p>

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
