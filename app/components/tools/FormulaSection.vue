<script setup lang="ts">
import { BookOpen, Scale } from 'lucide-vue-next';
import type { ToolFormulaSection } from '~/domain/tools';

defineProps<{
  section: ToolFormulaSection;
}>();
</script>

<template>
  <section
    aria-labelledby="tool-formula-heading"
    class="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-7"
  >
    <div class="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-1">
        <p class="inline-flex items-center gap-1.5 text-xs font-bold text-accent-text">
          <BookOpen class="h-3.5 w-3.5" />
          <span>مبنای محاسبه و فرمول قانونی</span>
        </p>
        <h2 id="tool-formula-heading" class="text-lg font-bold leading-snug text-primary sm:text-xl">
          {{ section.title }}
        </h2>
      </div>

      <span
        v-if="section.legalCitation"
        class="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-[11px] font-bold text-foreground"
      >
        <Scale class="h-3.5 w-3.5 text-accent" />
        <span>{{ section.legalCitation }}</span>
      </span>
    </div>

    <div class="article-prose mt-5 space-y-5 text-sm leading-8 text-foreground/90 sm:text-[15px]">
      <p>{{ section.summary }}</p>
      <slot />
    </div>
  </section>
</template>
