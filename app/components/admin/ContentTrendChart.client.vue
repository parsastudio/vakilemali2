<script setup lang="ts">
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import VChart from 'vue-echarts';
import type { ContentTrendPoint } from '~/domain/stats';

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent]);

const props = defineProps<{
  points: readonly ContentTrendPoint[];
}>();

const themeColors = useChartThemeColors();

const option = computed<LineChartOption>(() =>
  buildLineChartOption({
    themeColors,
    labels: props.points.map((p) => p.label),
    values: props.points.map((p) => p.count),
    seriesName: 'تعداد پست',
    metricLabel: 'تعداد پست',
    strokeColor: themeColors.primary,
    pointColor: themeColors.accent,
  }),
);
</script>

<template>
  <div class="h-72 w-full">
    <VChart v-if="points.length > 0 && themeColors.primary" :option="option" autoresize class="h-full w-full" />
    <div v-else class="flex h-full items-center justify-center text-sm text-muted-foreground">
      داده‌ای برای نمایش روند تولید محتوا وجود ندارد.
    </div>
  </div>
</template>
