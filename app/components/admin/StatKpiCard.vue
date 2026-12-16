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
    return 'border-accent/30 bg-accent/12 text-accent-text';
  }
  if (props.tone === 'warning') {
    return 'border-warning-border bg-warning-surface text-warning';
  }
  return 'border-border bg-surface-subtle text-primary';
});

const topAccentLineClass = computed(() => {
  if (props.tone === 'accent') {
    return 'via-accent/65';
  }
  if (props.tone === 'warning') {
    return 'via-warning/65';
  }
  return 'via-primary/20';
});
</script>

<template>
  <NuxtLink
    v-if="to"
    :to="to"
    class="group relative flex flex-col items-center justify-between overflow-hidden rounded-2xl border border-border bg-surface px-5 py-4 text-center shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-elevated"
  >
    <span
      class="pointer-events-none absolute inset-x-6 top-0 h-0.5 bg-gradient-to-l from-transparent to-transparent transition-opacity"
      :class="topAccentLineClass"
    />

    <div class="flex items-center justify-center gap-2">
      <span
        class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors"
        :class="iconWrapClass"
      >
        <slot name="icon" />
      </span>
      <span class="text-xs font-bold text-muted-foreground transition-colors group-hover:text-foreground">
        {{ title }}
      </span>
    </div>

    <p class="mt-2.5 text-3xl font-extrabold leading-none tracking-tight tabular-nums text-primary transition-colors group-hover:text-accent-text">
      {{ formatPersianNumber(value) }}
    </p>

    <p
      v-if="subtitle"
      class="mt-2.5 w-full truncate text-[11px] font-medium text-muted-foreground"
    >
      {{ subtitle }}
    </p>
  </NuxtLink>

  <div
    v-else
    class="relative flex flex-col items-center justify-between overflow-hidden rounded-2xl border border-border bg-surface px-5 py-4 text-center shadow-card"
  >
    <span
      class="pointer-events-none absolute inset-x-6 top-0 h-0.5 bg-gradient-to-l from-transparent to-transparent"
      :class="topAccentLineClass"
    />

    <div class="flex items-center justify-center gap-2">
      <span
        class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border"
        :class="iconWrapClass"
      >
        <slot name="icon" />
      </span>
      <span class="text-xs font-bold text-muted-foreground">
        {{ title }}
      </span>
    </div>

    <p class="mt-2.5 text-3xl font-extrabold leading-none tracking-tight tabular-nums text-primary">
      {{ formatPersianNumber(value) }}
    </p>

    <p
      v-if="subtitle"
      class="mt-2.5 w-full truncate text-[11px] font-medium text-muted-foreground"
    >
      {{ subtitle }}
    </p>
  </div>
</template>
