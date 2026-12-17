<script setup lang="ts" generic="T extends string">
export interface SegmentedTabOption<V extends string = string> {
  value: V;
  label: string;
  count?: number;
  dot?: boolean;
}

const props = withDefaults(
  defineProps<{
    modelValue: T;
    options: readonly SegmentedTabOption<T>[];
    variant?: 'primary' | 'surface';
    size?: 'xs' | 'sm';
    fullWidth?: boolean;
    bordered?: boolean;
  }>(),
  {
    variant: 'primary',
    size: 'xs',
    fullWidth: false,
    bordered: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: T];
}>();

const containerClass = computed(() => [
  'items-center gap-1 rounded-xl bg-surface-subtle p-1 font-bold',
  props.fullWidth ? 'grid w-full' : 'flex w-fit',
  props.bordered ? 'border border-border bg-surface shadow-card' : '',
  props.size === 'sm' ? 'text-xs sm:text-sm' : 'text-xs',
]);

const containerStyle = computed(() =>
  props.fullWidth
    ? { gridTemplateColumns: `repeat(${Math.max(1, props.options.length)}, minmax(0, 1fr))` }
    : undefined,
);

function buttonClass(isActive: boolean): string {
  const base =
    'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors';
  if (isActive) {
    return props.variant === 'surface'
      ? `${base} bg-surface text-primary shadow-card`
      : `${base} bg-primary text-primary-foreground shadow-card`;
  }
  return `${base} text-muted-foreground hover:text-foreground`;
}
</script>

<template>
  <div :class="containerClass" :style="containerStyle">
    <button
      v-for="opt in options"
      :key="opt.value"
      type="button"
      :class="buttonClass(modelValue === opt.value)"
      @click="emit('update:modelValue', opt.value)"
    >
      <span v-if="opt.dot" class="h-1.5 w-1.5 rounded-full bg-accent" />
      <span>{{ opt.label }}</span>
      <span
        v-if="opt.count !== undefined"
        class="rounded-full px-1.5 py-0.5 text-[10px] tabular-nums"
        :class="
          modelValue === opt.value && variant === 'primary'
            ? 'bg-accent text-accent-foreground'
            : 'bg-primary/10 text-primary'
        "
      >
        {{ toPersianDigits(opt.count) }}
      </span>
    </button>
  </div>
</template>
