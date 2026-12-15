<script setup lang="ts">
import { AlertTriangle, Trash2, X } from 'lucide-vue-next';
import type { AdminConfirmTone } from '~/composables/useAdminConfirm';

const props = defineProps<{
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  tone: AdminConfirmTone;
}>();

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();

const iconBoxClass = computed(() => {
  if (props.tone === 'danger') {
    return 'bg-destructive-surface text-destructive border-destructive-border';
  }
  if (props.tone === 'warning') {
    return 'bg-warning-surface text-warning border-warning-border';
  }
  return 'bg-primary/10 text-primary border-primary/20';
});

const confirmButtonClass = computed(() => {
  if (props.tone === 'danger') {
    return 'bg-destructive text-primary-foreground hover:opacity-90';
  }
  if (props.tone === 'warning') {
    return 'bg-warning text-primary-foreground hover:opacity-90';
  }
  return 'bg-primary text-primary-foreground hover:bg-primary-light';
});
</script>

<template>
  <UiAppModal
    :is-open="isOpen"
    max-width="max-w-md"
    :aria-label="title"
    @close="emit('cancel')"
  >
    <template #header>
      <div class="flex items-start justify-between gap-3 border-b border-border bg-surface-subtle px-5 py-4">
        <div class="flex items-center gap-3">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
            :class="iconBoxClass"
          >
            <Trash2 v-if="tone === 'danger'" class="h-5 w-5" />
            <AlertTriangle v-else class="h-5 w-5" />
          </div>
          <h3 class="text-base font-bold text-primary">{{ title }}</h3>
        </div>

        <button
          type="button"
          aria-label="بستن"
          class="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          @click="emit('cancel')"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </template>

    <div class="space-y-5 p-5">
      <p class="text-sm leading-7 text-foreground/90">{{ message }}</p>

      <div class="flex items-center justify-end gap-2.5 border-t border-border pt-4">
        <button
          type="button"
          class="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-surface-subtle sm:text-sm"
          @click="emit('cancel')"
        >
          {{ cancelLabel }}
        </button>

        <button
          type="button"
          class="rounded-xl px-5 py-2.5 text-xs font-bold shadow-card transition-all sm:text-sm"
          :class="confirmButtonClass"
          @click="emit('confirm')"
        >
          {{ confirmLabel }}
        </button>
      </div>
    </div>
  </UiAppModal>
</template>
