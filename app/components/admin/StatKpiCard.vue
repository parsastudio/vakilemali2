<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    title: string;
    value: number;
    subtitle?: string;
    to?: string;
    deltaPercent?: number | null;
    deltaLabel?: string;
  }>(),
  {
    subtitle: undefined,
    to: undefined,
    deltaPercent: undefined,
    deltaLabel: 'روند ۷ روز اخیر',
  },
);

const deltaBadge = computed(() => {
  if (props.deltaPercent === undefined || props.deltaPercent === null) return null;
  if (props.deltaPercent > 0) {
    return {
      text: `+${toPersianDigits(props.deltaPercent)}٪ ${props.deltaLabel}`,
      classes: 'border-success-border bg-success-surface text-success',
    };
  }
  if (props.deltaPercent < 0) {
    return {
      text: `-${toPersianDigits(Math.abs(props.deltaPercent))}٪ ${props.deltaLabel}`,
      classes: 'border-destructive-border bg-destructive-surface text-destructive',
    };
  }
  return {
    text: `بدون تغییر ${props.deltaLabel}`,
    classes: 'border-border bg-surface-subtle text-muted-foreground',
  };
});
</script>

<template>
  <NuxtLink
    v-if="to"
    :to="to"
    class="flex min-h-34 flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-card transition-all hover:border-primary/40 hover:shadow-elevated"
  >
    <div class="flex items-center justify-between text-muted-foreground">
      <span class="text-sm font-bold">{{ title }}</span>
      <slot name="icon" />
    </div>

    <div class="my-2 flex flex-col items-center gap-1.5 text-center">
      <p class="text-3xl font-bold text-primary md:text-4xl">
        {{ formatPersianNumber(value) }}
      </p>
      <span
        v-if="deltaBadge"
        class="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums"
        :class="deltaBadge.classes"
      >
        {{ deltaBadge.text }}
      </span>
    </div>

    <div class="min-h-4 text-center">
      <p v-if="subtitle" class="text-xs font-medium leading-5 text-muted-foreground">
        {{ subtitle }}
      </p>
    </div>
  </NuxtLink>

  <div
    v-else
    class="flex min-h-34 flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-card transition-shadow hover:shadow-elevated"
  >
    <div class="flex items-center justify-between text-muted-foreground">
      <span class="text-sm font-bold">{{ title }}</span>
      <slot name="icon" />
    </div>

    <div class="my-2 flex flex-col items-center gap-1.5 text-center">
      <p class="text-3xl font-bold text-primary md:text-4xl">
        {{ formatPersianNumber(value) }}
      </p>
      <span
        v-if="deltaBadge"
        class="inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums"
        :class="deltaBadge.classes"
      >
        {{ deltaBadge.text }}
      </span>
    </div>

    <div class="min-h-4 text-center">
      <p v-if="subtitle" class="text-xs font-medium leading-5 text-muted-foreground">
        {{ subtitle }}
      </p>
    </div>
  </div>
</template>
