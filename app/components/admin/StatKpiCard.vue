<script setup lang="ts">
defineProps<{
  title: string;
  value: number;
  subtitle?: string;
  to?: string;
}>();
</script>

<template>
  <NuxtLink
    v-if="to"
    :to="to"
    class="flex min-h-32 flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-card transition-all hover:border-primary/40 hover:shadow-elevated"
  >
    <div class="flex items-center justify-between text-muted-foreground">
      <span class="text-sm font-bold">{{ title }}</span>
      <slot name="icon" />
    </div>

    <div class="my-2 text-center">
      <p class="text-3xl font-bold text-primary md:text-4xl">
        {{ formatPersianNumber(value) }}
      </p>
    </div>

    <div class="h-4 text-center">
      <p v-if="subtitle" class="truncate text-xs font-medium text-muted-foreground">
        {{ subtitle }}
      </p>
    </div>
  </NuxtLink>

  <div
    v-else
    class="flex min-h-32 flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-card transition-shadow hover:shadow-elevated"
  >
    <div class="flex items-center justify-between text-muted-foreground">
      <span class="text-sm font-bold">{{ title }}</span>
      <slot name="icon" />
    </div>

    <div class="my-2 text-center">
      <p class="text-3xl font-bold text-primary md:text-4xl">
        {{ formatPersianNumber(value) }}
      </p>
    </div>

    <div class="h-4 text-center">
      <p v-if="subtitle" class="truncate text-xs font-medium text-muted-foreground">
        {{ subtitle }}
      </p>
    </div>
  </div>
</template>
