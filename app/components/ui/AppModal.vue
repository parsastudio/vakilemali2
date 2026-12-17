<script setup lang="ts">
import { onKeyStroke } from '@vueuse/core';
import { X } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    isOpen: boolean;
    title?: string;
    maxWidth?: string;
    panelClass?: string;
    headerClass?: string;
    ariaLabel?: string;
  }>(),
  {
    title: '',
    maxWidth: 'max-w-2xl',
    panelClass: '',
    headerClass: 'border-b border-border bg-surface-subtle px-6 py-4',
    ariaLabel: '',
  },
);

const emit = defineEmits<{
  close: [];
}>();

const activeModalLockCount = useState<number>('app-modal-scroll-lock-count', () => 0);
const savedBodyOverflow = useState<string>('app-modal-saved-overflow', () => '');
let hasLocalLock = false;

function acquireScrollLock(): void {
  if (!import.meta.client || hasLocalLock) return;
  hasLocalLock = true;
  if (activeModalLockCount.value === 0) {
    savedBodyOverflow.value = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  activeModalLockCount.value += 1;
}

function releaseScrollLock(): void {
  if (!import.meta.client || !hasLocalLock) return;
  hasLocalLock = false;
  activeModalLockCount.value = Math.max(0, activeModalLockCount.value - 1);
  if (activeModalLockCount.value === 0) {
    document.body.style.overflow = savedBodyOverflow.value;
  }
}

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      acquireScrollLock();
    } else {
      releaseScrollLock();
    }
  },
);

onMounted(() => {
  if (props.isOpen) {
    acquireScrollLock();
  }
});

onBeforeUnmount(() => {
  releaseScrollLock();
});

onKeyStroke('Escape', () => {
  if (props.isOpen) {
    emit('close');
  }
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      role="dialog"
      aria-modal="true"
      :aria-label="ariaLabel || title || undefined"
      class="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-shell-dark/60 p-4 backdrop-blur-sm"
      @click="emit('close')"
    >
      <div
        class="w-full overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated"
        :class="[maxWidth, panelClass]"
        @click.stop
      >
        <slot name="header">
          <div class="flex items-start justify-between gap-3" :class="headerClass">
            <slot name="header-content">
              <h3 class="text-lg font-bold text-primary">{{ title }}</h3>
            </slot>
            <button
              type="button"
              aria-label="بستن"
              class="shrink-0 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              @click="emit('close')"
            >
              <X class="h-5 w-5" />
            </button>
          </div>
        </slot>

        <slot />
      </div>
    </div>
  </Teleport>
</template>
