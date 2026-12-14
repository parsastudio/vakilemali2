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
import type { TrafficTrendPoint } from '~/domain/stats';

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent]);

type ChartOption = ComposeOption<LineSeriesOption | GridComponentOption | TooltipComponentOption>;

const props = withDefaults(
  defineProps<{
    series: readonly TrafficTrendPoint[];
    tone?: 'primary' | 'accent';
  }>(),
  {
    tone: 'primary',
  },
);

const themeColors = reactive({
  stroke: '',
  border: '',
  surface: '',
  foreground: '',
  mutedForeground: '',
});

onMounted(() => {
  const styles = getComputedStyle(document.documentElement);
  themeColors.stroke = styles.getPropertyValue(props.tone === 'accent' ? '--accent' : '--primary').trim();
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
    left: 44,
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
      return `<div dir="rtl" style="text-align:right"><strong>${first.name ?? ''}</strong><br/>بازدید: ${toPersianDigits(Number(first.value ?? 0).toLocaleString('en-US'))}</div>`;
    },
  },
  xAxis: {
    type: 'category',
    data: props.series.map((p) => p.jalaliLabel),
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
      name: 'بازدید',
      type: 'line',
      smooth: true,
      showSymbol: false,
      data: props.series.map((p) => p.views),
      lineStyle: {
        width: 3,
        color: themeColors.stroke,
      },
      itemStyle: {
        color: themeColors.stroke,
      },
      areaStyle: {
        opacity: 0.14,
        color: themeColors.stroke,
      },
    },
  ],
}));
</script>

<template>
  <div class="h-full w-full">
    <VChart v-if="series.length > 0 && themeColors.stroke" :option="option" autoresize class="h-full w-full" />
    <div v-else class="flex h-full items-center justify-center text-sm text-muted-foreground">
      داده‌ای برای رسم نمودار در این بازه ثبت نشده است.
    </div>
  </div>
</template>
