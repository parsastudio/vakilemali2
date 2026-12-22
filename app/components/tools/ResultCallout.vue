<script setup lang="ts">
import { Scale, ShieldAlert } from 'lucide-vue-next';
import type { ToolResultCalloutTone } from '~/domain/tools';

withDefaults(
  defineProps<{
    title: string;
    description: string;
    tone?: ToolResultCalloutTone;
  }>(),
  {
    tone: 'info',
  },
);
</script>

<template>
  <div
    role="status"
    aria-live="polite"
    class="rounded-xl border border-r-3 p-4 sm:p-5"
    :class="
      tone === 'action'
        ? 'border-accent/40 border-r-accent bg-accent/6'
        : 'border-border border-r-primary/70 bg-surface-subtle/75'
    "
  >
    <div class="flex items-start gap-3">
      <span
        class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
        :class="
          tone === 'action'
            ? 'border-accent/35 bg-surface text-accent-text'
            : 'border-border bg-surface text-primary'
        "
      >
        <ShieldAlert v-if="tone === 'action'" class="h-4 w-4" />
        <Scale v-else class="h-4 w-4" />
      </span>

      <div class="min-w-0 flex-1 space-y-1.5">
        <p class="text-sm font-bold leading-6 text-primary">
          {{ title }}
        </p>
        <p class="text-xs leading-6 text-foreground/85 sm:text-[13px]">
          {{ description }}
        </p>

        <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2.5 pt-2">
          <slot name="actions" />
        </div>
      </div>
    </div>
  </div>
</template>
