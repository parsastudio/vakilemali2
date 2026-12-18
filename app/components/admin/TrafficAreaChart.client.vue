<script setup lang="ts">
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import VChart from 'vue-echarts';
import { formatDurationSecondsFa } from '~/core/statsUtils';
import type { TrafficTrendPoint } from '~/domain/stats';

use([CanvasRenderer, LineChart, GridComponent, LegendComponent, TooltipComponent]);

const props = withDefaults(
  defineProps<{
    series: readonly TrafficTrendPoint[];
    tone?: 'primary' | 'accent';
    metric?: 'views' | 'duration' | 'conversions';
  }>(),
  {
    tone: 'primary',
    metric: 'views',
  },
);

const themeColors = useChartThemeColors();
const strokeColor = computed(() =>
  props.tone === 'accent' ? themeColors.accent : themeColors.primary,
);

const isDurationMode = computed(() => props.metric === 'duration');
const isConversionsMode = computed(() => props.metric === 'conversions');

const hasRenderableData = computed(() => {
  if (props.series.length === 0) return false;
  if (isDurationMode.value) {
    return props.series.some((p) => p.engagedReads > 0);
  }
  if (isConversionsMode.value) {
    return props.series.some((p) => p.conversions > 0 || p.intents > 0);
  }
  return true;
});

function formatDurationAxisTick(seconds: number): string {
  if (seconds <= 0) return '۰';
  if (seconds < 60) return `${toPersianDigits(seconds)} ث`;
  const mins = Math.round((seconds / 60) * 10) / 10;
  return `${toPersianDigits(mins)} د`;
}

const option = computed<LineChartOption | DualLineChartOption>(() => {
  if (isConversionsMode.value) {
    return buildDualLineChartOption({
      themeColors,
      labels: props.series.map((p) => p.jalaliLabel),
      primarySeries: {
        name: 'قصد اولیه (Intent)',
        values: props.series.map((p) => p.intents),
        color: themeColors.primary,
      },
      secondarySeries: {
        name: 'تبدیل نهایی (CTA)',
        values: props.series.map((p) => p.conversions),
        color: themeColors.accent,
      },
    });
  }

  return buildLineChartOption({
    themeColors,
    labels: props.series.map((p) => p.jalaliLabel),
    values: isDurationMode.value
      ? props.series.map((p) => p.avgEngagedSeconds)
      : props.series.map((p) => p.views),
    seriesName: isDurationMode.value ? 'میانگین مطالعه' : 'بازدید',
    metricLabel: isDurationMode.value ? 'میانگین مطالعه' : 'بازدید',
    strokeColor: strokeColor.value,
    pointColor: strokeColor.value,
    areaOpacity: 0.14,
    leftGrid: isDurationMode.value ? 52 : 44,
    showSymbol: props.series.length <= 14,
    yAxisFormatter: isDurationMode.value ? formatDurationAxisTick : undefined,
    tooltipFormatter: isDurationMode.value
      ? (idx, label) => {
          const point = props.series[idx];
          if (!point) return '';
          return `<div dir="rtl" style="text-align:right;line-height:1.8"><strong>${label}</strong><br/>میانگین مطالعه: ${formatDurationSecondsFa(point.avgEngagedSeconds)}<br/>مطالعه واقعی: ${toPersianDigits(point.engagedReads)} مورد (از ${formatPersianNumber(point.views)} بازدید)</div>`;
        }
      : undefined,
  });
});
</script>

<template>
  <div class="h-full w-full">
    <VChart v-if="hasRenderableData && themeColors.primary" :option="option" autoresize class="h-full w-full" />
    <div v-else class="flex h-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
      {{
        isDurationMode
          ? 'در این بازه زمانی هنوز مطالعه واقعی (حداقل ۱۵ ثانیه یا ۵۰٪ اسکرول) ثبت نشده است.'
          : isConversionsMode
            ? 'در این بازه زمانی هنوز قصد یا تبدیل CTA برای این مقاله ثبت نشده است.'
            : 'داده‌ای برای رسم نمودار در این بازه ثبت نشده است.'
      }}
    </div>
  </div>
</template>
