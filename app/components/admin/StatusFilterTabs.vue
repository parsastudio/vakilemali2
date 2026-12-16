<script setup lang="ts" generic="T extends string">
export interface AdminStatusFilterTab<V extends string = string> {
  id: V;
  label: string;
  count?: number;
}

defineProps<{
  modelValue: T;
  tabs: readonly AdminStatusFilterTab<T>[];
}>();

const emit = defineEmits<{
  'update:modelValue': [value: T];
}>();
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-surface p-1.5 shadow-card">
    <button
      v-for="tab in tabs"
      :key="tab.id"
      type="button"
      class="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors"
      :class="
        modelValue === tab.id
          ? 'bg-primary text-primary-foreground shadow-card'
          : 'text-muted-foreground hover:text-foreground'
      "
      @click="emit('update:modelValue', tab.id)"
    >
      <span>{{ tab.label }}</span>
      <span
        v-if="tab.count !== undefined"
        class="rounded-full px-1.5 py-0.5 text-[10px] tabular-nums"
        :class="
          modelValue === tab.id
            ? 'bg-accent text-accent-foreground'
            : 'bg-surface-subtle text-foreground'
        "
      >
        {{ toPersianDigits(tab.count) }}
      </span>
    </button>
  </div>
</template>
