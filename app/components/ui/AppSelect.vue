<script setup lang="ts" generic="T extends string | number">
import { ChevronDown } from 'lucide-vue-next';

export interface AppSelectOption<V extends string | number = string | number> {
  value: V;
  label: string;
  disabled?: boolean;
}

const props = withDefaults(
  defineProps<{
    id?: string;
    modelValue: T;
    options: readonly AppSelectOption<T>[];
    placeholder?: string;
    disabled?: boolean;
    triggerClass?: string;
    ariaLabel?: string;
  }>(),
  {
    id: undefined,
    placeholder: 'انتخاب کنید...',
    disabled: false,
    triggerClass:
      'h-12 w-full rounded-lg border border-input-border bg-input-bg px-4 text-sm text-foreground',
    ariaLabel: undefined,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: T];
}>();

const selectedOption = computed(
  () => props.options.find((opt) => opt.value === props.modelValue) ?? null,
);

const wrapperWidthClass = computed(
  () =>
    props.triggerClass
      .split(/\s+/)
      .filter((token) => /^(?:(?:sm|md|lg|xl|2xl):)?(?:w-|min-w-|max-w-)/.test(token))
      .join(' ') || 'w-full',
);

function handleChange(event: Event): void {
  const rawValue = (event.target as HTMLSelectElement).value;
  const matched = props.options.find((opt) => String(opt.value) === rawValue);
  if (matched && !matched.disabled) {
    emit('update:modelValue', matched.value);
  }
}
</script>

<template>
  <div class="relative max-w-full" :class="wrapperWidthClass">
    <select
      :id="id"
      :value="String(modelValue)"
      :disabled="disabled"
      :aria-label="ariaLabel"
      class="w-full appearance-none pl-9 text-right transition-colors outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
      :class="[triggerClass, !selectedOption ? 'text-muted-foreground' : '']"
      @change="handleChange"
    >
      <option v-if="!selectedOption" value="" disabled>
        {{ placeholder }}
      </option>
      <option
        v-for="opt in options"
        :key="String(opt.value)"
        :value="String(opt.value)"
        :disabled="opt.disabled"
      >
        {{ opt.label }}
      </option>
    </select>

    <ChevronDown
      class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
    />
  </div>
</template>
