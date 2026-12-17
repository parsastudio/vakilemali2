<script setup lang="ts">
import { TrendingUp } from 'lucide-vue-next';
import { formatDurationSecondsFa } from '~/core/statsUtils';
import type { PostChartSeriesDto } from '~/domain/stats';

const props = withDefaults(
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

const chartMetric = ref<'views' | 'duration'>('views');

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      chartMetric.value = 'views';
    }
  },
);
</script>

<template>
  <UiAppModal
    :is-open="isOpen"
    max-width="max-w-4xl"
    panel-class="rounded-3xl p-6 md:p-8"
    header-class="mb-6 flex-wrap gap-4"
    aria-label="تحلیل روند بازدید و مطالعه"
    @close="emit('close')"
  >
    <template #header-content>
      <div class="min-w-0 flex-1">
        <h3 class="flex items-center gap-2 text-lg font-bold text-primary md:text-2xl">
          <TrendingUp class="h-5 w-5 text-accent" />
          <span>{{ chartMetric === 'duration' ? 'روند مدت زمان مطالعه' : 'تحلیل روند بازدید' }}</span>
        </h3>
        <p class="mt-1 truncate text-sm font-bold text-muted-foreground">{{ postTitle }}</p>
        <p
          v-if="chartData && !isLoading"
          class="mt-1.5 flex flex-wrap items-center gap-3 text-xs font-medium tabular-nums text-muted-foreground"
        >
          <span>بازدید بازه: <strong class="text-primary">{{ formatPersianNumber(chartData.totalViews) }}</strong></span>
          <span>•</span>
          <span>مطالعه واقعی: <strong class="text-secondary">{{ formatPersianNumber(chartData.totalEngagedReads) }} مورد</strong></span>
          <span>•</span>
          <span>میانگین: <strong class="text-primary">{{ formatDurationSecondsFa(chartData.avgEngagedSeconds) }}</strong></span>
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <UiSegmentedTabs
          v-model="chartMetric"
          :options="[
            { value: 'views', label: 'بازدید' },
            { value: 'duration', label: 'مدت مطالعه' },
          ]"
        />

        <UiSegmentedTabs
          :model-value="period"
          :options="[
            { value: 'month', label: '۳۰ روز اخیر' },
            { value: 'year', label: 'یک‌ساله' },
          ]"
          @update:model-value="emit('changePeriod', $event)"
        />
      </div>
    </template>

    <div class="h-72 w-full md:h-80">
      <div v-if="isLoading" class="h-full w-full animate-pulse rounded-2xl bg-muted" />
      <UiAppErrorState v-else-if="error" :message="error" @retry="emit('retry')" />
      <AdminTrafficAreaChart
        v-else-if="chartData"
        :series="chartData.series"
        :metric="chartMetric"
        :tone="chartMetric === 'duration' ? 'primary' : 'accent'"
      />
    </div>
  </UiAppModal>
</template>
