<script setup lang="ts">
import { use } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import VChart from 'vue-echarts';
import type { TrafficConversionPoint } from '~/domain/stats';

use([CanvasRenderer, LineChart, GridComponent, LegendComponent, TooltipComponent]);

const props = defineProps<{
  points: readonly TrafficConversionPoint[];
}>();

const themeColors = useChartThemeColors();

const option = computed<DualLineChartOption>(() =>
  buildDualLineChartOption({
    themeColors,
    labels: props.points.map((p) => p.jalaliLabel),
    primarySeries: {
      name: 'بازدید سایت',
      values: props.points.map((p) => p.views),
      color: themeColors.primary,
    },
    secondarySeries: {
      name: 'کلیک تبدیل (CTA)',
      values: props.points.map((p) => p.conversions),
      color: themeColors.accent,
    },
  }),
);
</script>

<template>
  <div class="h-72 w-full">
    <VChart v-if="points.length > 0 && themeColors.primary" :option="option" autoresize class="h-full w-full" />
    <div v-else class="flex h-full items-center justify-center text-sm text-muted-foreground">
      داده‌ای برای رسم نمودار ۳۰ روز اخیر ثبت نشده است.
    </div>
  </div>
</template>
