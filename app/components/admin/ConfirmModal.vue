<script setup lang="ts">
import { AlertTriangle, Trash2 } from 'lucide-vue-next';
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

const iconBoxClass = computed(() =>
  props.tone === 'danger'
    ? 'bg-destructive-surface text-destructive border-destructive-border'
    : 'bg-warning-surface text-warning border-warning-border',
);

const confirmButtonClass = computed(() =>
  props.tone === 'danger'
    ? 'bg-destructive text-primary-foreground hover:opacity-90'
    : 'bg-warning text-primary-foreground hover:opacity-90',
);
</script>

<template>
  <UiAppModal
    :is-open="isOpen"
    max-width="max-w-md"
    header-class="border-b border-border bg-surface-subtle px-5 py-4"
    :aria-label="title"
    @close="emit('cancel')"
  >
    <template #header-content>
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
