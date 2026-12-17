<script setup lang="ts">
import { Search, X } from 'lucide-vue-next';

withDefaults(
  defineProps<{
    modelValue: string;
    placeholder: string;
    widthClass?: string;
    wrapperClass?: string;
    inputClass?: string;
    showClear?: boolean;
  }>(),
  {
    widthClass: 'w-56',
    wrapperClass: 'relative',
    inputClass:
      'h-10 rounded-xl border border-border bg-surface pr-3 text-xs text-foreground shadow-card outline-none focus:border-primary',
    showClear: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  submit: [];
}>();
</script>

<template>
  <form :class="wrapperClass" @submit.prevent="emit('submit')">
    <input
      :value="modelValue"
      type="text"
      :placeholder="placeholder"
      :class="[inputClass, widthClass, showClear ? 'pl-16' : 'pl-9']"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    >
    <button
      v-if="showClear && modelValue"
      type="button"
      aria-label="پاک کردن جستجو"
      class="absolute top-1/2 left-8 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-destructive"
      @click="emit('update:modelValue', '')"
    >
      <X class="h-3.5 w-3.5" />
    </button>
    <button
      type="submit"
      aria-label="جستجو"
      class="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground hover:text-primary"
    >
      <Search class="h-4 w-4" />
    </button>
  </form>
</template>
