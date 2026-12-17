<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';

const props = defineProps<{
  currentPage: number;
  totalPages: number;
}>();

const emit = defineEmits<{
  change: [page: number];
}>();

function goToPage(page: number): void {
  if (props.totalPages < 1) {
    return;
  }
  const clampedPage = Math.max(1, Math.min(props.totalPages, page));
  if (clampedPage === props.currentPage) {
    return;
  }
  emit('change', clampedPage);
}
</script>

<template>
  <nav
    v-if="totalPages > 1 || (currentPage > 1 && totalPages >= 1)"
    aria-label="صفحه‌بندی"
    class="mt-12 flex items-center justify-center gap-3"
  >
    <button
      type="button"
      :disabled="currentPage <= 1"
      class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-bold text-foreground shadow-card transition-colors hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-45"
      @click="goToPage(currentPage - 1)"
    >
      <ChevronRight class="h-4 w-4" />
      <span>قبلی</span>
    </button>

    <span class="rounded-xl bg-surface-subtle px-4 py-2 text-sm font-bold text-foreground">
      صفحه {{ toPersianDigits(currentPage) }} از {{ toPersianDigits(totalPages) }}
    </span>

    <button
      type="button"
      :disabled="currentPage >= totalPages"
      class="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-bold text-foreground shadow-card transition-colors hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-45"
      @click="goToPage(currentPage + 1)"
    >
      <span>بعدی</span>
      <ChevronLeft class="h-4 w-4" />
    </button>
  </nav>
</template>
