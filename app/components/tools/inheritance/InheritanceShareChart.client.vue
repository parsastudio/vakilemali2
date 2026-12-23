<script setup lang="ts">
import type { ComposeOption } from 'echarts/core';
import { use } from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { PieChart, type PieSeriesOption } from 'echarts/charts';
import { TooltipComponent, type TooltipComponentOption } from 'echarts/components';
import VChart from 'vue-echarts';
import type { InheritanceHeirGroup } from '~/domain/tools/inheritance';

export interface InheritanceChartSlice {
  key: string;
  label: string;
  value: number;
  shareLabel: string;
  amountLabel: string | null;
  group: InheritanceHeirGroup;
  opacity: number;
}

type DonutOption = ComposeOption<PieSeriesOption | TooltipComponentOption>;

use([SVGRenderer, PieChart, TooltipComponent]);

const props = withDefaults(
  defineProps<{
    slices: readonly InheritanceChartSlice[];
    centerTitle: string;
    centerValue: string;
  }>(),
  {},
);

const themeColors = useChartThemeColors();
const initOptions = { renderer: 'svg' as const };

function resolveGroupColor(group: InheritanceHeirGroup): string {
  if (group === 'spouse') return themeColors.accent;
  if (group === 'parent' || group === 'grandparent') return themeColors.primaryLight;
  if (group === 'sibling' || group === 'maternal_uncle') return themeColors.secondary;
  if (group === 'state') return themeColors.mutedForeground;
  return themeColors.primary;
}

const option = computed<DonutOption>(() => ({
  animationDuration: 350,
  tooltip: {
    trigger: 'item',
    confine: true,
    backgroundColor: themeColors.surface,
    borderColor: themeColors.border,
    textStyle: {
      color: themeColors.foreground,
      fontFamily: 'Vazirmatn, sans-serif',
      fontSize: 12,
    },
    formatter: (raw: unknown) => {
      const item = raw as { dataIndex?: number };
      const slice = props.slices[item.dataIndex ?? 0];
      if (!slice) return '';
      const percentText = toPersianDigits(String(slice.value).replace('.', '٫'));
      const amountRow = slice.amountLabel ? `<br/>مبلغ: ${slice.amountLabel}` : '';
      return `<div dir="rtl" style="text-align:right;line-height:1.8"><strong>${slice.label}</strong><br/>سهم: <span dir="ltr">${slice.shareLabel}</span> · ${percentText}٪${amountRow}</div>`;
    },
  },
  series: [
    {
      name: 'سهم‌الارث',
      type: 'pie',
      radius: ['62%', '88%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: false,
      label: { show: false },
      labelLine: { show: false },
      emphasis: {
        scale: true,
        scaleSize: 3,
      },
      data: props.slices.map((slice) => ({
        name: slice.label,
        value: slice.value,
        itemStyle: {
          color: resolveGroupColor(slice.group),
          opacity: slice.opacity,
          borderColor: themeColors.surface,
          borderWidth: 2,
        },
      })),
    },
  ],
}));
</script>

<template>
  <div class="relative mx-auto flex h-[216px] w-[216px] shrink-0 items-center justify-center">
    <VChart
      v-if="slices.length > 0 && themeColors.primary"
      :option="option"
      :init-options="initOptions"
      autoresize
      class="h-[216px] w-[216px]"
    />
    <div
      v-else
      class="h-[172px] w-[172px] animate-pulse rounded-full border-[18px] border-muted bg-transparent"
    />

    <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-7 text-center">
      <span class="text-[11px] font-medium text-muted-foreground">
        {{ centerTitle }}
      </span>
      <span class="mt-0.5 text-sm font-extrabold leading-tight tabular-nums text-primary">
        {{ centerValue }}
      </span>
    </div>
  </div>
</template>
