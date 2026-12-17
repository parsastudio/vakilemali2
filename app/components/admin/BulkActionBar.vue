<script setup lang="ts">
import { X } from 'lucide-vue-next';

withDefaults(
  defineProps<{
    selectedCount: number;
    unitLabel?: string;
    variant?: 'card' | 'banner';
  }>(),
  {
    unitLabel: 'مورد',
    variant: 'card',
  },
);

const emit = defineEmits<{
  clear: [];
}>();
</script>

<template>
  <div
    class="flex flex-wrap items-center justify-between gap-3 bg-primary/5 px-4 py-3"
    :class="
      variant === 'card'
        ? 'rounded-2xl border border-primary/30 shadow-card'
        : 'border-b border-primary/20'
    "
  >
    <div class="flex items-center gap-3">
      <button
        type="button"
        aria-label="لغو انتخاب"
        class="rounded-full p-1 text-primary hover:bg-primary/10"
        @click="emit('clear')"
      >
        <X class="h-4 w-4" />
      </button>
      <span class="text-sm font-bold text-primary">
        {{ toPersianDigits(selectedCount) }} {{ unitLabel }} انتخاب شده
      </span>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <slot />
    </div>
  </div>
</template>
