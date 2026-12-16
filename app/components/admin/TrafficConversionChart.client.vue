<script setup lang="ts">
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import type { ComposeOption } from 'echarts/core';
import type { LineSeriesOption } from 'echarts/charts';
import type {
  GridComponentOption,
  LegendComponentOption,
  TooltipComponentOption,
} from 'echarts/components';
import VChart from 'vue-echarts';
import type { TrafficConversionPoint } from '~/domain/stats';

use([CanvasRenderer, LineChart, GridComponent, LegendComponent, TooltipComponent]);

type DualChartOption = ComposeOption<
  LineSeriesOption | GridComponentOption | LegendComponentOption | TooltipComponentOption
>;

const props = defineProps<{
  points: readonly TrafficConversionPoint[];
}>();

const themeColors = useChartThemeColors();

const option = computed<DualChartOption>(() => ({
  grid: {
    top: 38,
    right: 42,
    bottom: 28,
    left: 42,
  },
  legend: {
    top: 0,
    left: 'center',
    itemWidth: 12,
    itemHeight: 8,
    textStyle: {
      color: themeColors.mutedForeground,
      fontSize: 12,
      fontFamily: 'Vazirmatn, sans-serif',
    },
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
      if (list.length === 0) return '';
      const first = list[0] as { axisValueLabel?: string } | undefined;
      const header = `<strong>${first?.axisValueLabel ?? ''}</strong>`;
      const rows = list
        .map((entry) => {
          const item = entry as { seriesName?: string; value?: number; color?: string };
          return `<div><span style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-left:6px;background:${item.color ?? ''}"></span>${item.seriesName ?? ''}: ${formatPersianNumber(Number(item.value ?? 0))}</div>`;
        })
        .join('');
      return `<div dir="rtl" style="text-align:right;line-height:1.8">${header}${rows}</div>`;
    },
  },
  xAxis: {
    type: 'category',
    data: props.points.map((p) => p.jalaliLabel),
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      color: themeColors.mutedForeground,
      fontSize: 11,
      fontFamily: 'Vazirmatn, sans-serif',
    },
  },
  yAxis: [
    {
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
    {
      type: 'value',
      minInterval: 1,
      splitLine: { show: false },
      axisLabel: {
        color: themeColors.accent,
        fontSize: 11,
        fontFamily: 'Vazirmatn, sans-serif',
        formatter: (val: number) => toPersianDigits(val),
      },
    },
  ],
  series: [
    {
      name: 'بازدید سایت',
      type: 'line',
      yAxisIndex: 0,
      smooth: true,
      showSymbol: false,
      data: props.points.map((p) => p.views),
      lineStyle: {
        width: 2.5,
        color: themeColors.primary,
      },
      itemStyle: {
        color: themeColors.primary,
      },
      areaStyle: {
        opacity: 0.12,
        color: themeColors.primary,
      },
    },
    {
      name: 'کلیک تبدیل (CTA)',
      type: 'line',
      yAxisIndex: 1,
      smooth: true,
      showSymbol: false,
      data: props.points.map((p) => p.conversions),
      lineStyle: {
        width: 2.5,
        color: themeColors.accent,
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
      داده‌ای برای رسم نمودار ۳۰ روز اخیر ثبت نشده است.
    </div>
  </div>
</template>
