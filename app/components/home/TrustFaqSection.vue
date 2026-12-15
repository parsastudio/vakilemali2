<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next';
import { OFFICE_FAQS, OFFICE_PROCESS_STEPS } from '~/core/ctaContent';

const openFaqIndex = ref<number | null>(0);

function toggleFaq(idx: number): void {
  openFaqIndex.value = openFaqIndex.value === idx ? null : idx;
}
</script>

<template>
  <section class="border-t border-border bg-background py-16 md:py-20">
    <div class="mx-auto max-w-6xl space-y-14 px-4 sm:px-6">
      <div>
        <div class="mb-8 border-b border-border pb-4">
          <p class="mb-1.5 text-xs font-bold text-accent-text">شفافیت از لحظه اول</p>
          <h2 class="text-xl font-bold text-primary md:text-2xl">
            از اولین تماس تا شروع دفاع چه مراحلی طی می‌شود؟
          </h2>
        </div>

        <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div
            v-for="item in OFFICE_PROCESS_STEPS"
            :key="item.step"
            class="rounded-2xl border border-border bg-surface p-6"
          >
            <span class="mb-3 block text-lg font-bold tabular-nums text-accent-text">
              گام {{ item.step }}
            </span>
            <h3 class="mb-2 text-base font-bold text-primary">
              {{ item.title }}
            </h3>
            <p class="text-sm leading-7 text-muted-foreground">
              {{ item.desc }}
            </p>
          </div>
        </div>
      </div>

      <div class="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div class="lg:col-span-4">
          <p class="mb-1.5 text-xs font-bold text-accent-text">پاسخ به ابهام‌های رایج</p>
          <h2 class="text-xl font-bold text-primary md:text-2xl">
            سوالات متداول پیش از مشاوره
          </h2>
          <p class="mt-2 text-sm leading-7 text-muted-foreground">
            مهم‌ترین پرسش‌های مراجعان درباره محرمانگی مدارک، زمان پاسخگویی و نحوه تعیین هزینه.
          </p>
        </div>

        <div class="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface lg:col-span-8">
          <div v-for="(faq, idx) in OFFICE_FAQS" :key="faq.question">
            <button
              type="button"
              :aria-expanded="openFaqIndex === idx"
              class="flex w-full items-center justify-between gap-4 px-5 py-4 text-right transition-colors hover:bg-surface-subtle/60"
              @click="toggleFaq(idx)"
            >
              <span class="text-sm font-bold leading-7 text-primary sm:text-[15px]">
                {{ faq.question }}
              </span>
              <ChevronDown
                class="h-4 w-4 shrink-0 text-muted-foreground transition-transform"
                :class="openFaqIndex === idx ? 'rotate-180 text-primary' : ''"
              />
            </button>

            <div
              v-show="openFaqIndex === idx"
              class="border-t border-border/60 bg-surface-subtle/40 px-5 py-4 text-sm leading-7 text-muted-foreground"
            >
              {{ faq.answer }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
