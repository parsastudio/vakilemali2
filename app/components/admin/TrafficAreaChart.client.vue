<script setup lang="ts">
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import VChart from 'vue-echarts';
import type { TrafficTrendPoint } from '~/domain/stats';

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent]);

const props = withDefaults(
  defineProps<{
    series: readonly TrafficTrendPoint[];
    tone?: 'primary' | 'accent';
  }>(),
  {
    tone: 'primary',
  },
);

const themeColors = useChartThemeColors();
const strokeColor = computed(() =>
  props.tone === 'accent' ? themeColors.accent : themeColors.primary,
);

const option = computed<LineChartOption>(() =>
  buildLineChartOption({
    themeColors,
    labels: props.series.map((p) => p.jalaliLabel),
    values: props.series.map((p) => p.views),
    seriesName: 'بازدید',
    metricLabel: 'بازدید',
    strokeColor: strokeColor.value,
    pointColor: strokeColor.value,
    areaOpacity: 0.14,
    leftGrid: 44,
  }),
);
</script>

<template>
  <div class="h-full w-full">
    <VChart v-if="series.length > 0 && strokeColor" :option="option" autoresize class="h-full w-full" />
    <div v-else class="flex h-full items-center justify-center text-sm text-muted-foreground">
      داده‌ای برای رسم نمودار در این بازه ثبت نشده است.
    </div>
  </div>
</template>
