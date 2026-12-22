<script setup lang="ts">
import {
  ArrowLeft,
  Banknote,
  Briefcase,
  Calculator,
  FileText,
  Landmark,
  Scale,
} from 'lucide-vue-next';
import { TOOL_CATEGORY_LABELS } from '~/core/tools/registry';
import type { ToolIconName, ToolMeta } from '~/domain/tools';

const props = withDefaults(
  defineProps<{
    tool: ToolMeta;
    variant?: 'featured' | 'compact';
  }>(),
  {
    variant: 'featured',
  },
);

const ICON_MAP: Record<ToolIconName, typeof Scale> = {
  scale: Scale,
  calculator: Calculator,
  landmark: Landmark,
  'file-text': FileText,
  banknote: Banknote,
  briefcase: Briefcase,
};

const iconComponent = computed(() => ICON_MAP[props.tool.iconName]);
const isLive = computed(() => props.tool.status === 'live');
const categoryLabel = computed(() => TOOL_CATEGORY_LABELS[props.tool.category]);
</script>

<template>
  <NuxtLink
    v-if="isLive"
    :to="tool.path"
    class="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
    :class="variant === 'compact' ? 'p-4' : 'p-6'"
  >
    <span
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-6 top-0 h-0.5 bg-gradient-to-l from-transparent via-accent/60 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
    />

    <div class="space-y-3.5">
      <div class="flex items-start justify-between gap-3">
        <span
          class="flex shrink-0 items-center justify-center rounded-xl border border-border bg-surface-subtle text-primary transition-colors group-hover:border-accent/40 group-hover:bg-accent/10 group-hover:text-accent-text"
          :class="variant === 'compact' ? 'h-10 w-10' : 'h-12 w-12'"
        >
          <component :is="iconComponent" :class="variant === 'compact' ? 'h-4.5 w-4.5' : 'h-5 w-5'" />
        </span>

        <span class="rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-bold text-accent-text">
          {{ categoryLabel }}
        </span>
      </div>

      <div class="space-y-1.5">
        <h3
          class="font-bold leading-7 text-primary transition-colors group-hover:text-accent-text"
          :class="variant === 'compact' ? 'text-sm sm:text-[15px]' : 'text-lg'"
        >
          {{ tool.shortTitle }}
        </h3>

        <p
          class="text-muted-foreground"
          :class="variant === 'compact' ? 'line-clamp-2 text-xs leading-6' : 'line-clamp-3 text-sm leading-7'"
        >
          {{ tool.description }}
        </p>
      </div>
    </div>

    <div
      class="flex items-center justify-between gap-2 border-t border-border/70 text-xs font-bold"
      :class="variant === 'compact' ? 'mt-4 pt-3' : 'mt-6 pt-4'"
    >
      <span v-if="variant === 'featured'" class="truncate text-[11px] font-medium text-muted-foreground">
        {{ tool.legalBasis }}
      </span>
      <span v-else class="text-[11px] font-medium text-muted-foreground">
        محاسبه آنلاین
      </span>

      <span class="inline-flex shrink-0 items-center gap-1 text-primary transition-colors group-hover:text-accent-text">
        <span>ورود به ابزار</span>
        <ArrowLeft class="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
      </span>
    </div>
  </NuxtLink>

  <article
    v-else
    aria-disabled="true"
    class="flex h-full flex-col justify-between rounded-2xl border border-dashed border-border bg-surface-subtle/50"
    :class="variant === 'compact' ? 'p-4' : 'p-6'"
  >
    <div class="space-y-3.5">
      <div class="flex items-start justify-between gap-3">
        <span
          class="flex shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-muted-foreground"
          :class="variant === 'compact' ? 'h-10 w-10' : 'h-12 w-12'"
        >
          <component :is="iconComponent" :class="variant === 'compact' ? 'h-4.5 w-4.5' : 'h-5 w-5'" />
        </span>

        <span class="rounded-md border border-warning-border bg-warning-surface px-2 py-0.5 text-[11px] font-bold text-warning">
          در حال آماده‌سازی
        </span>
      </div>

      <div class="space-y-1.5">
        <h3
          class="font-bold leading-7 text-foreground/80"
          :class="variant === 'compact' ? 'text-sm sm:text-[15px]' : 'text-lg'"
        >
          {{ tool.shortTitle }}
        </h3>

        <p
          class="text-muted-foreground"
          :class="variant === 'compact' ? 'line-clamp-2 text-xs leading-6' : 'line-clamp-3 text-sm leading-7'"
        >
          {{ tool.description }}
        </p>
      </div>
    </div>

    <div
      class="flex items-center justify-between gap-2 border-t border-border/60 text-[11px] font-medium text-muted-foreground"
      :class="variant === 'compact' ? 'mt-4 pt-3' : 'mt-6 pt-4'"
    >
      <span class="truncate">{{ categoryLabel }}</span>
      <span>بازبینی حقوقی</span>
    </div>
  </article>
</template>
