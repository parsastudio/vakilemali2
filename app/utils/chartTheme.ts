import type { ComposeOption } from 'echarts/core';
import type { LineSeriesOption } from 'echarts/charts';
import type {
  GridComponentOption,
  LegendComponentOption,
  TooltipComponentOption,
} from 'echarts/components';

export type LineChartOption = ComposeOption<
  LineSeriesOption | GridComponentOption | TooltipComponentOption
>;

export type DualLineChartOption = ComposeOption<
  LineSeriesOption | GridComponentOption | LegendComponentOption | TooltipComponentOption
>;

export function useChartThemeColors() {
  const themeColors = reactive({
    primary: '',
    primaryLight: '',
    secondary: '',
    accent: '',
    border: '',
    surface: '',
    foreground: '',
    mutedForeground: '',
  });

  onMounted(() => {
    const styles = getComputedStyle(document.documentElement);
    themeColors.primary = styles.getPropertyValue('--primary').trim();
    themeColors.primaryLight = styles.getPropertyValue('--primary-light').trim();
    themeColors.secondary = styles.getPropertyValue('--secondary').trim();
    themeColors.accent = styles.getPropertyValue('--accent').trim();
    themeColors.border = styles.getPropertyValue('--border').trim();
    themeColors.surface = styles.getPropertyValue('--surface').trim();
    themeColors.foreground = styles.getPropertyValue('--foreground').trim();
    themeColors.mutedForeground = styles.getPropertyValue('--muted-foreground').trim();
  });

  return themeColors;
}

type ChartThemeColors = ReturnType<typeof useChartThemeColors>;

function wrapRtlTooltipHtml(body: string): string {
  return `<div dir="rtl" style="text-align:right;line-height:1.8">${body}</div>`;
}

function buildLineSeriesOption(params: {
  name: string;
  values: readonly number[];
  color: string;
  pointColor?: string;
  lineWidth?: number;
  areaOpacity?: number;
  yAxisIndex?: number;
  showSymbol?: boolean;
}): LineSeriesOption {
  return {
    name: params.name,
    type: 'line',
    smooth: true,
    showSymbol: params.showSymbol ?? false,
    data: [...params.values],
    lineStyle: {
      width: params.lineWidth ?? 2.5,
      color: params.color,
    },
    itemStyle: {
      color: params.pointColor ?? params.color,
    },
    ...(params.yAxisIndex !== undefined ? { yAxisIndex: params.yAxisIndex } : {}),
    ...(params.areaOpacity !== undefined
      ? { areaStyle: { opacity: params.areaOpacity, color: params.color } }
      : {}),
  };
}

function buildChartTooltip(
  themeColors: ChartThemeColors,
  formatter: TooltipComponentOption['formatter'],
): TooltipComponentOption {
  return {
    trigger: 'axis',
    backgroundColor: themeColors.surface,
    borderColor: themeColors.border,
    textStyle: {
      color: themeColors.foreground,
      fontFamily: 'Vazirmatn, sans-serif',
    },
    formatter,
  };
}

function buildChartXAxis(themeColors: ChartThemeColors, labels: readonly string[]) {
  return {
    type: 'category' as const,
    data: [...labels],
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      color: themeColors.mutedForeground,
      fontSize: 11,
      fontFamily: 'Vazirmatn, sans-serif',
    },
  };
}

function buildChartYAxis(
  themeColors: ChartThemeColors,
  options: {
    showSplitLine?: boolean;
    labelColor?: string;
    formatter?: (val: number) => string;
  } = {},
) {
  return {
    type: 'value' as const,
    minInterval: 1,
    splitLine:
      options.showSplitLine === false
        ? { show: false }
        : {
            lineStyle: {
              color: themeColors.border,
              type: 'dashed' as const,
            },
          },
    axisLabel: {
      color: options.labelColor ?? themeColors.mutedForeground,
      fontSize: 11,
      fontFamily: 'Vazirmatn, sans-serif',
      formatter: (val: number) =>
        options.formatter ? options.formatter(val) : toPersianDigits(val),
    },
  };
}

export function buildLineChartOption(params: {
  themeColors: ChartThemeColors;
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
    tooltip: buildChartTooltip(themeColors, (rawParams: unknown) => {
      const list = Array.isArray(rawParams) ? rawParams : [];
      const first = list[0] as { dataIndex?: number; name?: string; value?: number } | undefined;
      if (!first) return '';
      const idx = typeof first.dataIndex === 'number' ? first.dataIndex : 0;
      const label = first.name ?? '';
      const value = Number(first.value ?? 0);
      if (params.tooltipFormatter) {
        return params.tooltipFormatter(idx, label, value);
      }
      return wrapRtlTooltipHtml(
        `<strong>${label}</strong><br/>${params.metricLabel}: ${formatPersianNumber(value)}`,
      );
    }),
    xAxis: buildChartXAxis(themeColors, params.labels),
    yAxis: buildChartYAxis(themeColors, { formatter: params.yAxisFormatter }),
    series: [
      buildLineSeriesOption({
        name: params.seriesName,
        values: params.values,
        color: params.strokeColor,
        pointColor: params.pointColor,
        lineWidth: 3,
        areaOpacity: params.areaOpacity,
        showSymbol: params.showSymbol,
      }),
    ],
  };
}

export function buildDualLineChartOption(params: {
  themeColors: ChartThemeColors;
  labels: readonly string[];
  primarySeries: { name: string; values: readonly number[]; color: string };
  secondarySeries: { name: string; values: readonly number[]; color: string };
}): DualLineChartOption {
  const { themeColors } = params;
  return {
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
    tooltip: buildChartTooltip(themeColors, (rawParams: unknown) => {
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
      return wrapRtlTooltipHtml(`${header}${rows}`);
    }),
    xAxis: buildChartXAxis(themeColors, params.labels),
    yAxis: [
      buildChartYAxis(themeColors),
      buildChartYAxis(themeColors, {
        showSplitLine: false,
        labelColor: params.secondarySeries.color,
      }),
    ],
    series: [
      buildLineSeriesOption({
        name: params.primarySeries.name,
        values: params.primarySeries.values,
        color: params.primarySeries.color,
        yAxisIndex: 0,
        areaOpacity: 0.12,
      }),
      buildLineSeriesOption({
        name: params.secondarySeries.name,
        values: params.secondarySeries.values,
        color: params.secondarySeries.color,
        yAxisIndex: 1,
      }),
    ],
  };
}
