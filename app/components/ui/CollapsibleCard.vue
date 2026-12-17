<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next';

withDefaults(
  defineProps<{
    isOpen: boolean;
    headerClass?: string;
    bodyClass?: string;
  }>(),
  {
    headerClass: 'px-4 py-3.5',
    bodyClass: 'p-4',
  },
);

const emit = defineEmits<{
  toggle: [];
}>();
</script>

<template>
  <div class="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
    <button
      type="button"
      class="flex w-full items-center justify-between gap-2 text-right transition-colors hover:bg-surface-subtle/60"
      :class="headerClass"
      :aria-expanded="isOpen"
      @click="emit('toggle')"
    >
      <span class="flex min-w-0 items-center gap-2 text-sm font-bold text-primary">
        <slot name="title" />
      </span>

      <span class="flex shrink-0 items-center gap-2">
        <slot name="meta" />
        <ChevronDown
          class="h-4 w-4 text-muted-foreground transition-transform"
          :class="isOpen ? 'rotate-180' : ''"
        />
      </span>
    </button>

    <div v-show="isOpen" class="border-t border-border" :class="bodyClass">
      <slot />
    </div>
  </div>
</template>
