<script setup lang="ts">
import { ChevronDown, HelpCircle } from 'lucide-vue-next';
import type { ToolFaqItem } from '~/domain/tools';

const props = withDefaults(
  defineProps<{
    faqs: readonly ToolFaqItem[];
    heading?: string;
    subtitle?: string;
    defaultOpenIndex?: number | null;
  }>(),
  {
    heading: 'سوالات متداول',
    subtitle: 'پاسخ کوتاه و دقیق به پرسش‌های پرتکرار کاربران درباره این محاسبه‌گر و قواعد قانونی آن.',
    defaultOpenIndex: 0,
  },
);

const openIndex = ref<number | null>(props.defaultOpenIndex);

function toggle(idx: number): void {
  openIndex.value = openIndex.value === idx ? null : idx;
}
</script>

<template>
  <section aria-labelledby="tool-faq-heading" class="space-y-5">
    <div class="space-y-1.5 border-b border-border pb-4">
      <p class="inline-flex items-center gap-1.5 text-xs font-bold text-accent-text">
        <HelpCircle class="h-3.5 w-3.5" />
        <span>رفع ابهام‌های رایج</span>
      </p>
      <h2 id="tool-faq-heading" class="text-xl font-bold text-primary sm:text-2xl">
        {{ heading }}
      </h2>
      <p class="max-w-2xl text-sm leading-7 text-muted-foreground">
        {{ subtitle }}
      </p>
    </div>

    <div class="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      <div v-for="(faq, idx) in faqs" :key="faq.question">
        <h3>
          <button
            :id="`tool-faq-trigger-${idx}`"
            type="button"
            :aria-expanded="openIndex === idx"
            :aria-controls="`tool-faq-panel-${idx}`"
            class="flex w-full items-center justify-between gap-4 px-5 py-4 text-right transition-colors hover:bg-surface-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            @click="toggle(idx)"
          >
            <span class="text-sm font-bold leading-7 text-primary sm:text-[15px]">
              {{ faq.question }}
            </span>
            <ChevronDown
              aria-hidden="true"
              class="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200"
              :class="openIndex === idx ? 'rotate-180 text-accent-text' : ''"
            />
          </button>
        </h3>

        <div
          v-show="openIndex === idx"
          :id="`tool-faq-panel-${idx}`"
          role="region"
          :aria-labelledby="`tool-faq-trigger-${idx}`"
          class="border-t border-border/60 bg-surface-subtle/45 px-5 py-4 text-sm leading-7 text-muted-foreground"
        >
          {{ faq.answer }}
        </div>
      </div>
    </div>
  </section>
</template>
