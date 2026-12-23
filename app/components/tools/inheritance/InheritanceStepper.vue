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
  <div class="flex items-center justify-between gap-4 py-3">
    <div class="min-w-0">
      <p
        class="truncate text-sm transition-colors"
        :class="modelValue > 0 ? 'font-bold text-primary' : 'font-medium text-foreground'"
      >
        {{ label }}
      </p>
      <p v-if="hint" class="mt-0.5 text-xs text-muted-foreground">
        {{ hint }}
      </p>
    </div>

    <div
      class="flex shrink-0 items-center gap-1.5 rounded-full border p-1 transition-colors"
      :class="modelValue > 0 ? 'border-primary/35 bg-primary/4' : 'border-border bg-surface'"
    >
      <button
        type="button"
        :disabled="modelValue <= min"
        :aria-label="`کاهش ${label}`"
        class="flex h-8 w-8 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface-subtle hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-30"
        @click="decrement"
      >
        <Minus class="h-3.5 w-3.5" />
      </button>

      <span
        class="min-w-9 text-center text-sm tabular-nums transition-colors"
        :class="modelValue > 0 ? 'font-extrabold text-primary' : 'font-medium text-muted-foreground'"
      >
        {{ toPersianDigits(modelValue) }}<span v-if="unitLabel" class="mr-0.5 text-[10px] font-medium text-muted-foreground">{{ unitLabel }}</span>
      </span>

      <button
        type="button"
        :disabled="modelValue >= max"
        :aria-label="`افزایش ${label}`"
        class="flex h-8 w-8 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-30"
        :class="
          modelValue > 0
            ? 'bg-primary text-primary-foreground hover:bg-primary-light'
            : 'bg-surface-subtle text-primary hover:bg-primary hover:text-primary-foreground'
        "
        @click="increment"
      >
        <Plus class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
</template>
