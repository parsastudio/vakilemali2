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
  showSymbol?: boolean;
  yAxisFormatter?: (val: number) => string;
  tooltipFormatter?: (index: number, label: string, value: number) => string;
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
        const first = list[0] as { dataIndex?: number; name?: string; value?: number } | undefined;
        if (!first) return '';
        const idx = typeof first.dataIndex === 'number' ? first.dataIndex : 0;
        const label = first.name ?? '';
        const value = Number(first.value ?? 0);
        if (params.tooltipFormatter) {
          return params.tooltipFormatter(idx, label, value);
        }
        return `<div dir="rtl" style="text-align:right"><strong>${label}</strong><br/>${params.metricLabel}: ${formatPersianNumber(value)}</div>`;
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
        formatter: (val: number) =>
          params.yAxisFormatter ? params.yAxisFormatter(val) : toPersianDigits(val),
      },
    },
    series: [
      {
        name: params.seriesName,
        type: 'line',
        smooth: true,
        showSymbol: params.showSymbol ?? false,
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
