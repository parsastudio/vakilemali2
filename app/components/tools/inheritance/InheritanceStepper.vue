<script setup lang="ts">
import { Minus, Plus } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    label: string;
    hint?: string;
    modelValue: number;
    min?: number;
    max?: number;
    unitLabel?: string;
  }>(),
  {
    hint: undefined,
    min: 0,
    max: 20,
    unitLabel: '',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: number];
}>();

function decrement(): void {
  if (props.modelValue > props.min) {
    emit('update:modelValue', props.modelValue - 1);
  }
}

function increment(): void {
  if (props.modelValue < props.max) {
    emit('update:modelValue', props.modelValue + 1);
  }
}
</script>

<template>
  <div
    class="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors"
    :class="
      modelValue > 0
        ? 'border-primary/40 bg-primary/4'
        : 'border-border bg-surface hover:border-border/90'
    "
  >
    <div class="min-w-0">
      <p class="truncate text-xs font-bold text-foreground sm:text-[13px]">
        {{ label }}
      </p>
      <p v-if="hint" class="truncate text-[11px] text-muted-foreground">
        {{ hint }}
      </p>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <button
        type="button"
        :disabled="modelValue <= min"
        :aria-label="`کاهش ${label}`"
        class="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-35"
        @click="decrement"
      >
        <Minus class="h-3.5 w-3.5" />
      </button>

      <span class="min-w-9 text-center text-sm font-bold tabular-nums text-primary">
        {{ toPersianDigits(modelValue) }}<span v-if="unitLabel" class="mr-0.5 text-[10px] font-medium text-muted-foreground">{{ unitLabel }}</span>
      </span>

      <button
        type="button"
        :disabled="modelValue >= max"
        :aria-label="`افزایش ${label}`"
        class="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-35"
        @click="increment"
      >
        <Plus class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
</template>
