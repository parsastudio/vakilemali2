import type { ComposeOption } from 'echarts/core';
import type { LineSeriesOption } from 'echarts/charts';
import type { GridComponentOption, TooltipComponentOption } from 'echarts/components';

export type LineChartOption = ComposeOption<
  LineSeriesOption | GridComponentOption | TooltipComponentOption
>;

export function useChartThemeColors() {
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

  return themeColors;
}

export function buildLineChartOption(params: {
  themeColors: ReturnType<typeof useChartThemeColors>;
  labels: readonly string[];
  values: readonly number[];
  seriesName: string;
  metricLabel: string;
  strokeColor: string;
  pointColor: string;
  areaOpacity?: number;
  leftGrid?: number;
}): LineChartOption {
  const { themeColors } = params;
  return {
    grid: {
      top: 16,
      right: 16,
      bottom: 28,
      left: params.leftGrid ?? 40,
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
        return `<div dir="rtl" style="text-align:right"><strong>${first.name ?? ''}</strong><br/>${params.metricLabel}: ${formatPersianNumber(Number(first.value ?? 0))}</div>`;
      },
    },
    xAxis: {
      type: 'category',
      data: [...params.labels],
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
        name: params.seriesName,
        type: 'line',
        smooth: true,
        showSymbol: false,
        data: [...params.values],
        lineStyle: {
          width: 3,
          color: params.strokeColor,
        },
        itemStyle: {
          color: params.pointColor,
        },
        ...(params.areaOpacity !== undefined
          ? {
              areaStyle: {
                opacity: params.areaOpacity,
                color: params.strokeColor,
              },
            }
          : {}),
      },
    ],
  };
}
