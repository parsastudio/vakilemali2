<script setup lang="ts">
import { AlertTriangle, RotateCcw } from 'lucide-vue-next';

withDefaults(
  defineProps<{
    title?: string;
    message?: string;
    retryLabel?: string;
  }>(),
  {
    title: 'خطا در دریافت اطلاعات',
    message: 'ارتباط با سرور با مشکل مواجه شد. لطفاً دوباره تلاش کنید.',
    retryLabel: 'تلاش مجدد',
  },
);

const emit = defineEmits<{
  retry: [];
}>();
</script>

<template>
  <div
    role="alert"
    class="flex flex-col items-center justify-center rounded-2xl border border-destructive-border bg-destructive-surface px-6 py-10 text-center"
  >
    <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface text-destructive shadow-card">
      <AlertTriangle class="h-6 w-6" />
    </div>
    <h3 class="text-base font-bold text-destructive">{{ title }}</h3>
    <p class="mt-1.5 max-w-md text-sm text-muted-foreground">{{ message }}</p>
    <button
      type="button"
      class="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-card transition-colors hover:bg-primary-light"
      @click="emit('retry')"
    >
      <RotateCcw class="h-4 w-4" />
      <span>{{ retryLabel }}</span>
    </button>
  </div>
</template>
