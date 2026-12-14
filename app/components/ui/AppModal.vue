<script setup lang="ts">
import { X } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    isOpen: boolean;
    title?: string;
    maxWidth?: string;
    panelClass?: string;
    ariaLabel?: string;
  }>(),
  {
    title: '',
    maxWidth: 'max-w-2xl',
    panelClass: '',
    ariaLabel: '',
  },
);

const emit = defineEmits<{
  close: [];
}>();

function onKeyDown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && props.isOpen) {
    emit('close');
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      role="dialog"
      aria-modal="true"
      :aria-label="ariaLabel || title || undefined"
      class="fixed inset-0 z-50 flex items-center justify-center bg-shell-dark/60 p-4 backdrop-blur-sm"
      @click="emit('close')"
    >
      <div
        class="w-full overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated"
        :class="[maxWidth, panelClass]"
        @click.stop
      >
        <slot name="header">
          <div class="flex items-center justify-between border-b border-border bg-surface-subtle px-6 py-4">
            <h3 class="text-lg font-bold text-primary">{{ title }}</h3>
            <button
              type="button"
              aria-label="بستن"
              class="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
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
