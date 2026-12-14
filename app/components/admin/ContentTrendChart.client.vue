<script setup lang="ts">
import { use, type ComposeOption } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart, type LineSeriesOption } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  type GridComponentOption,
  type TooltipComponentOption,
} from 'echarts/components';
import VChart from 'vue-echarts';
import type { ContentTrendPoint } from '~/domain/stats';

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent]);

type ChartOption = ComposeOption<LineSeriesOption | GridComponentOption | TooltipComponentOption>;

const props = defineProps<{
  points: readonly ContentTrendPoint[];
}>();

const themeColors = reactive({
  primary: '',
  accent: '',
  border: '',
  surface: '',
  foreground: '',
  mutedForeground: '',
});

onMounted(() => {
  const styles = getComputedStyle(document.documentElement);
  themeColors.primary = styles.getPropertyValue('--primary').trim();
  themeColors.accent = styles.getPropertyValue('--accent').trim();
  themeColors.border = styles.getPropertyValue('--border').trim();
  themeColors.surface = styles.getPropertyValue('--surface').trim();
  themeColors.foreground = styles.getPropertyValue('--foreground').trim();
  themeColors.mutedForeground = styles.getPropertyValue('--muted-foreground').trim();
});

const option = computed<ChartOption>(() => ({
  grid: {
    top: 16,
    right: 16,
    bottom: 28,
    left: 40,
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: themeColors.surface,
    borderColor: themeColors.border,
    textStyle: {
      color: themeColors.foreground,
      fontFamily: 'Vazirmatn, sans-serif',
    },
    formatter: (rawParams: unknown) => {
      const list = Array.isArray(rawParams) ? rawParams : [];
      const first = list[0] as { name?: string; value?: number } | undefined;
      if (!first) return '';
      return `<div dir="rtl" style="text-align:right"><strong>${first.name ?? ''}</strong><br/>تعداد پست: ${toPersianDigits(first.value ?? 0)}</div>`;
    },
  },
  xAxis: {
    type: 'category',
    data: props.points.map((p) => p.label),
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      color: themeColors.mutedForeground,
      fontSize: 11,
      fontFamily: 'Vazirmatn, sans-serif',
    },
  },
  yAxis: {
    type: 'value',
    minInterval: 1,
    splitLine: {
      lineStyle: {
        color: themeColors.border,
        type: 'dashed',
      },
    },
    axisLabel: {
      color: themeColors.mutedForeground,
      fontSize: 11,
      fontFamily: 'Vazirmatn, sans-serif',
      formatter: (val: number) => toPersianDigits(val),
    },
  },
  series: [
    {
      name: 'تعداد پست',
      type: 'line',
      smooth: true,
      showSymbol: false,
      data: props.points.map((p) => p.count),
      lineStyle: {
        width: 3,
        color: themeColors.primary,
      },
      itemStyle: {
        color: themeColors.accent,
      },
    },
  ],
}));
</script>

<template>
  <div class="h-72 w-full">
    <VChart v-if="points.length > 0 && themeColors.primary" :option="option" autoresize class="h-full w-full" />
    <div v-else class="flex h-full items-center justify-center text-sm text-muted-foreground">
      داده‌ای برای نمایش روند تولید محتوا وجود ندارد.
    </div>
  </div>
</template>
