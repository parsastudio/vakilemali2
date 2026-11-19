<script setup lang="ts">
import { ArrowLeft, Eye, Star } from 'lucide-vue-next';
import { toPersianDigits } from '~/core/normalize';
import type { TopPostStatItem } from '~/domain/stats';

const props = defineProps<{
  topPosts: {
    day: TopPostStatItem[];
    month: TopPostStatItem[];
    allTime: TopPostStatItem[];
  };
}>();

const activeTab = ref<'day' | 'month' | 'allTime'>('day');

const currentItems = computed(() => props.topPosts[activeTab.value] ?? []);
</script>

<template>
  <div class="flex h-full flex-col rounded-2xl border border-border bg-surface p-5 shadow-card">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 class="flex items-center gap-2 text-lg font-bold text-primary">
        <Star class="h-5 w-5 text-accent" />
        <span>پست‌های برتر</span>
      </h2>

      <div class="flex items-center gap-1 rounded-xl bg-surface-subtle p-1 text-xs font-bold">
        <button
          v-for="tab in [
            { id: 'day', label: 'امروز' },
            { id: 'month', label: 'ماه' },
            { id: 'allTime', label: 'کل' },
          ] as const"
          :key="tab.id"
          type="button"
          class="rounded-lg px-3 py-1.5 transition-colors"
          :class="
            activeTab === tab.id
              ? 'bg-primary text-primary-foreground shadow-card'
              : 'text-muted-foreground hover:text-foreground'
          "
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <div class="flex-1 space-y-1.5">
      <UiAppEmptyState
        v-if="currentItems.length === 0"
        title="داده‌ای ثبت نشده است"
        description="در این بازه زمانی هنوز بازدیدی برای مقالات ثبت نشده است."
      />

      <NuxtLink
        v-for="post in currentItems"
        v-else
        :key="post.id"
        :to="`/${post.slug}`"
        target="_blank"
        class="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-surface-subtle"
      >
        <span class="truncate font-bold text-foreground">{{ post.title }}</span>
        <span class="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs font-bold text-primary">
          <Eye class="h-3.5 w-3.5 text-accent" />
          <span>{{ toPersianDigits(post.views.toLocaleString('en-US')) }}</span>
        </span>
      </NuxtLink>
    </div>

    <div class="mt-4 border-t border-border pt-3 text-center">
      <NuxtLink
        to="/admin/statistics/list"
        class="inline-flex items-center gap-1.5 text-xs font-bold text-primary transition-colors hover:text-accent"
      >
        <span>مشاهده آمار کامل بازدیدها</span>
        <ArrowLeft class="h-4 w-4" />
      </NuxtLink>
    </div>
  </div>
</template>
