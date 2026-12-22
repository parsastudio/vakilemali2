<script setup lang="ts">
import { AlertTriangle, ArrowLeft } from 'lucide-vue-next';
import type { ToolMistakeItem } from '~/domain/tools';

withDefaults(
  defineProps<{
    mistakes: readonly ToolMistakeItem[];
    heading?: string;
    subtitle?: string;
  }>(),
  {
    heading: 'اشتباهات رایج که حق شما را ضایع می‌کند',
    subtitle: 'پیش از هر اقدام قضایی یا توافق با طرف مقابل، این خطاهای متداول را بررسی کنید.',
  },
);
</script>

<template>
  <section aria-labelledby="tool-mistakes-heading" class="space-y-5">
    <div class="space-y-1.5 border-b border-border pb-4">
      <p class="inline-flex items-center gap-1.5 text-xs font-bold text-accent-text">
        <AlertTriangle class="h-3.5 w-3.5" />
        <span>نکات حیاتی پیش از اقدام</span>
      </p>
      <h2 id="tool-mistakes-heading" class="text-xl font-bold text-primary sm:text-2xl">
        {{ heading }}
      </h2>
      <p class="max-w-2xl text-sm leading-7 text-muted-foreground">
        {{ subtitle }}
      </p>
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <article
        v-for="(item, idx) in mistakes"
        :key="item.title"
        class="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card"
      >
        <div class="space-y-2.5">
          <div class="flex items-center gap-2.5">
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-accent/35 bg-accent/10 text-xs font-bold tabular-nums text-accent-text">
              {{ toPersianDigits(String(idx + 1).padStart(2, '0')) }}
            </span>
            <h3 class="text-sm font-bold leading-7 text-primary sm:text-[15px]">
              {{ item.title }}
            </h3>
          </div>

          <p class="text-xs leading-7 text-muted-foreground sm:text-sm">
            {{ item.description }}
          </p>
        </div>

        <NuxtLink
          v-if="item.articleSlug"
          :to="`/${item.articleSlug}`"
          class="inline-flex w-fit items-center gap-1.5 text-xs font-bold text-accent-text transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <span>{{ item.articleLabel || 'مطالعه راهنمای کامل' }}</span>
          <ArrowLeft class="h-3.5 w-3.5" />
        </NuxtLink>
      </article>
    </div>
  </section>
</template>
