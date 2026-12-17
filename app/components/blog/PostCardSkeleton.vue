<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'editorial' | 'featured' | 'ranked';
  }>(),
  {
    variant: 'editorial',
  },
);
</script>

<template>
  <div
    v-if="variant === 'featured'"
    class="flex animate-pulse flex-col overflow-hidden rounded-2xl border border-border bg-surface"
  >
    <div class="aspect-[16/10] w-full bg-muted" />
    <div class="space-y-3 p-5 sm:p-6">
      <div class="h-3 w-20 rounded bg-muted" />
      <div class="h-5 w-4/5 rounded bg-muted" />
      <div class="h-3.5 w-full rounded bg-muted" />
    </div>
  </div>

  <div
    v-else-if="variant === 'ranked'"
    class="flex animate-pulse items-center gap-4 rounded-xl border border-border p-3.5"
  >
    <div class="h-5 w-7 rounded bg-muted" />
    <div class="aspect-[4/3] w-20 shrink-0 rounded-lg bg-muted sm:w-24" />
    <div class="flex-1 space-y-2">
      <div class="h-3 w-16 rounded bg-muted" />
      <div class="h-4 w-4/5 rounded bg-muted" />
    </div>
  </div>

  <div
    v-else
    class="flex animate-pulse flex-row gap-3.5 rounded-xl border border-border p-3 sm:flex-col sm:border-0 sm:p-0"
  >
    <div class="aspect-[4/3] w-28 shrink-0 rounded-lg bg-muted sm:aspect-[16/10] sm:w-full sm:rounded-xl" />
    <div class="flex-1 space-y-2.5 sm:w-full">
      <div class="h-3 w-20 rounded bg-muted" />
      <div class="h-4 w-full rounded bg-muted" />
      <div class="h-4 w-3/4 rounded bg-muted" />
    </div>
  </div>
</template>
