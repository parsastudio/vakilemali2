<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    title: string;
    value: number;
    subtitle?: string;
    to?: string;
    tone?: 'default' | 'accent' | 'warning';
  }>(),
  {
    subtitle: undefined,
    to: undefined,
    tone: 'default',
  },
);

const iconWrapClass = computed(() => {
  if (props.tone === 'accent') {
    return 'border-accent/30 bg-accent/10 text-accent-text';
  }
  if (props.tone === 'warning') {
    return 'border-warning-border bg-warning-surface text-warning';
  }
  return 'border-border bg-surface-subtle text-primary';
});
</script>

<template>
  <NuxtLink
    v-if="to"
    :to="to"
    class="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-card transition-all hover:border-primary/40 hover:shadow-elevated"
  >
    <div class="min-w-0 flex-1">
      <p class="truncate text-xs font-bold text-muted-foreground">{{ title }}</p>
      <p class="mt-1 text-2xl font-bold leading-none tabular-nums text-primary transition-colors group-hover:text-accent-text">
        {{ formatPersianNumber(value) }}
      </p>
      <p v-if="subtitle" class="mt-1.5 truncate text-[11px] font-medium text-muted-foreground">
        {{ subtitle }}
      </p>
    </div>

    <div
      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors"
      :class="iconWrapClass"
    >
      <slot name="icon" />
    </div>
  </NuxtLink>

  <div
    v-else
    class="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-card"
  >
    <div class="min-w-0 flex-1">
      <p class="truncate text-xs font-bold text-muted-foreground">{{ title }}</p>
      <p class="mt-1 text-2xl font-bold leading-none tabular-nums text-primary">
        {{ formatPersianNumber(value) }}
      </p>
      <p v-if="subtitle" class="mt-1.5 truncate text-[11px] font-medium text-muted-foreground">
        {{ subtitle }}
      </p>
    </div>

    <div
      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
      :class="iconWrapClass"
    >
      <slot name="icon" />
    </div>
  </div>
</template>
