<script setup lang="ts">
import { Search } from 'lucide-vue-next';

withDefaults(
  defineProps<{
    modelValue: string;
    placeholder: string;
    widthClass?: string;
  }>(),
  {
    widthClass: 'w-56',
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  submit: [];
}>();
</script>

<template>
  <form class="relative" @submit.prevent="emit('submit')">
    <input
      :value="modelValue"
      type="text"
      :placeholder="placeholder"
      class="h-10 rounded-xl border border-border bg-surface pr-3 pl-9 text-xs text-foreground shadow-card outline-none focus:border-primary"
      :class="widthClass"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    >
    <button
      type="submit"
      aria-label="جستجو"
      class="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground hover:text-primary"
    >
      <Search class="h-4 w-4" />
    </button>
  </form>
</template>
