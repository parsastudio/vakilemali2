<script setup lang="ts">
import { TrendingUp, X } from 'lucide-vue-next';
import type { PostChartSeriesDto } from '~/domain/stats';

withDefaults(
  defineProps<{
    isOpen: boolean;
    postTitle: string;
    period?: 'month' | 'year';
    chartData: PostChartSeriesDto | null;
    isLoading: boolean;
    error: string | null;
  }>(),
  {
    period: 'month',
  },
);

const emit = defineEmits<{
  close: [];
  retry: [];
  changePeriod: [period: 'month' | 'year'];
}>();
</script>

<template>
  <UiAppModal
    :is-open="isOpen"
    max-width="max-w-4xl"
    panel-class="rounded-3xl p-6 md:p-8"
    aria-label="تحلیل روند بازدید"
    @close="emit('close')"
  >
    <template #header>
      <div class="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div class="min-w-0 flex-1">
          <h3 class="flex items-center gap-2 text-lg font-bold text-primary md:text-2xl">
            <TrendingUp class="h-5 w-5 text-accent" />
            <span>تحلیل روند بازدید</span>
          </h3>
          <p class="mt-1 truncate text-sm font-bold text-muted-foreground">{{ postTitle }}</p>
        </div>

        <div class="flex items-center gap-2">
          <div class="flex rounded-xl bg-surface-subtle p-1 text-xs font-bold">
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 transition-colors"
              :class="
                period === 'month'
                  ? 'bg-primary text-primary-foreground shadow-card'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="emit('changePeriod', 'month')"
            >
              ۳۰ روز اخیر
            </button>
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 transition-colors"
              :class="
                period === 'year'
                  ? 'bg-primary text-primary-foreground shadow-card'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="emit('changePeriod', 'year')"
            >
              یک‌ساله
            </button>
          </div>

          <button
            type="button"
            aria-label="بستن مودال"
            class="rounded-full p-2 text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground"
            @click="emit('close')"
          >
            <X class="h-5 w-5" />
          </button>
        </div>
      </div>
    </template>

    <div class="h-72 w-full md:h-80">
      <div v-if="isLoading" class="h-full w-full animate-pulse rounded-2xl bg-muted" />
      <UiAppErrorState v-else-if="error" :message="error" @retry="emit('retry')" />
      <AdminTrafficAreaChart
        v-else-if="chartData"
        :series="chartData.series"
        tone="accent"
      />
    </div>
  </UiAppModal>
</template>
