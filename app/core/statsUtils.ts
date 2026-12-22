import { CTA_PLACEMENT_LABELS, STATIC_PAGE_LABELS } from '~/core/analyticsUtils';
import {
  formatJalaliDate,
  formatUtcDateKey,
  getJalaliMonthBucket,
  getTehranDateKey,
  jalaliToGregorianDateKey,
} from '~/core/date';
import { toPersianDigits } from '~/core/normalize';
import type {
  CtaChannel,
  CtaIntentAction,
  CtaPlacement,
  StaticPageKey,
} from '~/domain/analytics';
import type {
  ContentTrendPoint,
  StatsPeriod,
  TrafficConversionPoint,
  TrafficTrendPoint,
} from '~/domain/stats';

interface DailyTrafficBreakdownRow {
  viewDate: string;
  views: number;
  google: number;
  social: number;
  direct: number;
  mobile: number;
  desktop: number;
}

interface DailyPostTrafficBreakdownRow extends DailyTrafficBreakdownRow {
  engagedReads: number;
  totalEngagedSeconds: number;
}

interface ResolvedStatsRange {
  startDate: string;
  endDate: string;
  chartStartDate: string;
  rangeLabel: string;
}

export function shiftTehranDateKey(baseDateKey: string, deltaDays: number): string {
  const parts = baseDateKey.split('-').map(Number);
  const year = parts[0] ?? 2026;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  const utcDate = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return formatUtcDateKey(utcDate);
}

function diffDateKeysInDays(startKey: string, endKey: string): number {
  const startUtc = Date.parse(`${startKey}T00:00:00.000Z`);
  const endUtc = Date.parse(`${endKey}T00:00:00.000Z`);
  if (Number.isNaN(startUtc) || Number.isNaN(endUtc)) return 0;
  return Math.max(0, Math.round((endUtc - startUtc) / 86_400_000));
}

export function formatShortJalaliDayMonth(dateKey: string): string {
  const formatted = formatJalaliDate(`${dateKey}T12:00:00.000Z`, { format: 'numeric' });
  const parts = formatted.split('/');
  if (parts.length === 3) {
    return `${parts[1]}/${parts[2]}`;
  }
  return formatted;
}

export function resolveStatsDateRange(
  period: StatsPeriod,
  startDateJalali?: string,
  endDateJalali?: string,
  now: Date = new Date(),
): ResolvedStatsRange {
  const tehranToday = getTehranDateKey(now);
  let startDate = tehranToday;
  let endDate = tehranToday;

  if (period === 'custom' && startDateJalali && endDateJalali) {
    const gStart = jalaliToGregorianDateKey(startDateJalali);
    const gEnd = jalaliToGregorianDateKey(endDateJalali);
    if (gStart && gEnd) {
      if (gStart <= gEnd) {
        startDate = gStart;
        endDate = gEnd;
      } else {
        startDate = gEnd;
        endDate = gStart;
      }
    }
  } else if (period === 'yesterday') {
    const yesterday = shiftTehranDateKey(tehranToday, -1);
    startDate = yesterday;
    endDate = yesterday;
  } else if (period === 'week') {
    startDate = shiftTehranDateKey(tehranToday, -6);
  } else if (period === 'month') {
    startDate = shiftTehranDateKey(tehranToday, -29);
  } else if (period === 'year') {
    startDate = shiftTehranDateKey(tehranToday, -364);
  }

  const spanDays = diffDateKeysInDays(startDate, endDate);
  const chartDays = Math.max(30, spanDays);
  const chartStartDate = shiftTehranDateKey(endDate, -chartDays);

  const startLabel = formatJalaliDate(`${startDate}T12:00:00.000Z`, { format: 'numeric' });
  const endLabel = formatJalaliDate(`${endDate}T12:00:00.000Z`, { format: 'numeric' });

  return {
    startDate,
    endDate,
    chartStartDate,
    rangeLabel: `از ${startLabel} تا ${endLabel}`,
  };
}

export function aggregateJalaliContentTrend(
  createdDates: Array<Date | string>,
): ContentTrendPoint[] {
  const buckets = new Map<string, { label: string; count: number }>();

  for (const raw of createdDates) {
    const bucket = getJalaliMonthBucket(raw);
    const existing = buckets.get(bucket.key);
    if (existing) {
      existing.count += 1;
    } else {
      buckets.set(bucket.key, { label: bucket.label, count: 1 });
    }
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => ({
      key,
      label: value.label,
      count: value.count,
    }));
}

function buildTrafficTrendPoint(
  dateKey: string,
  agg?: {
    views: number;
    engagedReads: number;
    totalEngagedSeconds: number;
    intents: number;
    conversions: number;
  },
): TrafficTrendPoint {
  const views = agg?.views ?? 0;
  const engagedReads = agg?.engagedReads ?? 0;
  const totalEngagedSeconds = agg?.totalEngagedSeconds ?? 0;
  return {
    dateKey,
    jalaliLabel: formatShortJalaliDayMonth(dateKey),
    views,
    engagedReads,
    avgEngagedSeconds: engagedReads > 0 ? Math.round(totalEngagedSeconds / engagedReads) : 0,
    intents: agg?.intents ?? 0,
    conversions: agg?.conversions ?? 0,
  };
}

export function mergeDailyTrafficTrends(
  primaryRows: ReadonlyArray<{
    viewDate: string;
    views: number;
    engagedReads?: number;
    totalEngagedSeconds?: number;
    intents?: number;
    conversions?: number;
  }>,
  secondaryRows: ReadonlyArray<{ viewDate: string; views: number }>,
  dateRange?: { startDateKey: string; endDateKey: string },
): TrafficTrendPoint[] {
  const byDate = new Map<
    string,
    {
      views: number;
      engagedReads: number;
      totalEngagedSeconds: number;
      intents: number;
      conversions: number;
    }
  >();

  for (const row of primaryRows) {
    const current = byDate.get(row.viewDate) ?? {
      views: 0,
      engagedReads: 0,
      totalEngagedSeconds: 0,
      intents: 0,
      conversions: 0,
    };
    current.views += row.views;
    current.engagedReads += row.engagedReads ?? 0;
    current.totalEngagedSeconds += row.totalEngagedSeconds ?? 0;
    current.intents += row.intents ?? 0;
    current.conversions += row.conversions ?? 0;
    byDate.set(row.viewDate, current);
  }
  for (const row of secondaryRows) {
    const current = byDate.get(row.viewDate) ?? {
      views: 0,
      engagedReads: 0,
      totalEngagedSeconds: 0,
      intents: 0,
      conversions: 0,
    };
    current.views += row.views;
    byDate.set(row.viewDate, current);
  }

  if (dateRange && dateRange.startDateKey <= dateRange.endDateKey) {
    const rawDiff = diffDateKeysInDays(dateRange.startDateKey, dateRange.endDateKey);
    const totalDays = Math.min(731, rawDiff);
    const effectiveStart =
      rawDiff > 731
        ? shiftTehranDateKey(dateRange.endDateKey, -totalDays)
        : dateRange.startDateKey;
    const points: TrafficTrendPoint[] = [];

    for (let i = 0; i <= totalDays; i++) {
      const dateKey = shiftTehranDateKey(effectiveStart, i);
      points.push(buildTrafficTrendPoint(dateKey, byDate.get(dateKey)));
    }

    return points;
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, agg]) => buildTrafficTrendPoint(dateKey, agg));
}

export function formatDurationSecondsFa(totalSeconds: number): string {
  const clean = Math.max(0, Math.round(totalSeconds));
  if (clean === 0) return '—';
  const minutes = Math.floor(clean / 60);
  const seconds = clean % 60;
  if (minutes === 0) {
    return `${toPersianDigits(seconds)} ثانیه`;
  }
  if (seconds === 0) {
    return `${toPersianDigits(minutes)} دقیقه`;
  }
  return `${toPersianDigits(minutes)} دقیقه و ${toPersianDigits(seconds)} ثانیه`;
}

export function calculateRatePercent(part: number, total: number, decimals = 1): number {
  if (total <= 0 || part <= 0) return 0;
  const factor = 10 ** decimals;
  return Math.round((part / total) * 100 * factor) / factor;
}

export function formatRatePercentFa(part: number, total: number, decimals = 1): string {
  return `${toPersianDigits(calculateRatePercent(part, total, decimals))}٪`;
}

export function calculateDeltaPercent(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function calculateCompletedPeriodDeltaPercent(
  dailyTotals: ReadonlyArray<{ dateKey: string; value: number }>,
  tehranToday: string,
  periodDays: number,
): number | null {
  const cleanDays = Math.max(1, Math.floor(periodDays));
  const byDate = new Map<string, number>();
  for (const row of dailyTotals) {
    byDate.set(row.dateKey, (byDate.get(row.dateKey) ?? 0) + row.value);
  }

  let recentTotal = 0;
  for (let i = 1; i <= cleanDays; i++) {
    recentTotal += byDate.get(shiftTehranDateKey(tehranToday, -i)) ?? 0;
  }

  let previousTotal = 0;
  for (let i = cleanDays + 1; i <= cleanDays * 2; i++) {
    previousTotal += byDate.get(shiftTehranDateKey(tehranToday, -i)) ?? 0;
  }

  return calculateDeltaPercent(recentTotal, previousTotal);
}

export function buildStaticPageBreakdown(
  rows: ReadonlyArray<{ pageKey: StaticPageKey; views: number }>,
): Array<{ pageKey: StaticPageKey; label: string; views: number }> {
  const viewsByKey = new Map(rows.map((r) => [r.pageKey, r.views]));
  return (Object.keys(STATIC_PAGE_LABELS) as StaticPageKey[]).map((key) => ({
    pageKey: key,
    label: STATIC_PAGE_LABELS[key],
    views: viewsByKey.get(key) ?? 0,
  }));
}

export function summarizeMonthlyTrafficBreakdowns(params: {
  postDailyRows: readonly DailyPostTrafficBreakdownRow[];
  pageDailyRows: readonly DailyTrafficBreakdownRow[];
  monthStart: string;
  tehranToday: string;
}) {
  let todayPostViews = 0;
  let todayPageViews = 0;
  let monthEngagedReads = 0;
  let monthTotalSeconds = 0;
  const channelBreakdown = { google: 0, social: 0, direct: 0 };
  const deviceBreakdown = { mobile: 0, desktop: 0 };

  const addBreakdowns = (row: DailyTrafficBreakdownRow) => {
    channelBreakdown.google += row.google;
    channelBreakdown.social += row.social;
    channelBreakdown.direct += row.direct;
    deviceBreakdown.mobile += row.mobile;
    deviceBreakdown.desktop += row.desktop;
  };

  for (const row of params.postDailyRows) {
    if (row.viewDate === params.tehranToday) {
      todayPostViews = row.views;
    }
    if (row.viewDate >= params.monthStart) {
      monthEngagedReads += row.engagedReads;
      monthTotalSeconds += row.totalEngagedSeconds;
      addBreakdowns(row);
    }
  }

  for (const row of params.pageDailyRows) {
    if (row.viewDate === params.tehranToday) {
      todayPageViews = row.views;
    }
    if (row.viewDate >= params.monthStart) {
      addBreakdowns(row);
    }
  }

  return {
    todayPostViews,
    todayPageViews,
    todayViews: todayPostViews + todayPageViews,
    monthAvgEngagedSeconds:
      monthEngagedReads > 0 ? Math.round(monthTotalSeconds / monthEngagedReads) : 0,
    channelBreakdown,
    deviceBreakdown,
  };
}

export function buildDailyTrafficAndConversionTrend(
  startDateKey: string,
  endDateKey: string,
  primaryViewRows: ReadonlyArray<{ viewDate: string; views: number }>,
  secondaryViewRows: ReadonlyArray<{ viewDate: string; views: number }>,
  conversionRows: ReadonlyArray<{ eventDate: string; conversions: number }>,
): TrafficConversionPoint[] {
  const viewsByDate = new Map<string, number>();
  for (const row of primaryViewRows) {
    viewsByDate.set(row.viewDate, (viewsByDate.get(row.viewDate) ?? 0) + row.views);
  }
  for (const row of secondaryViewRows) {
    viewsByDate.set(row.viewDate, (viewsByDate.get(row.viewDate) ?? 0) + row.views);
  }

  const conversionsByDate = new Map<string, number>();
  for (const row of conversionRows) {
    conversionsByDate.set(
      row.eventDate,
      (conversionsByDate.get(row.eventDate) ?? 0) + row.conversions,
    );
  }

  const totalDays = Math.min(366, diffDateKeysInDays(startDateKey, endDateKey));
  const points: TrafficConversionPoint[] = [];

  for (let i = 0; i <= totalDays; i++) {
    const dateKey = shiftTehranDateKey(startDateKey, i);
    points.push({
      dateKey,
      jalaliLabel: formatShortJalaliDayMonth(dateKey),
      views: viewsByDate.get(dateKey) ?? 0,
      conversions: conversionsByDate.get(dateKey) ?? 0,
    });
  }

  return points;
}

export function computePlacementFunnelStats(
  placement: CtaPlacement,
  channelCounts: Partial<Record<CtaChannel, number>>,
  actionCounts: Partial<Record<CtaIntentAction, number>>,
) {
  const eitaa = channelCounts.eitaa ?? 0;
  const whatsapp = channelCounts.whatsapp ?? 0;
  const phone = channelCounts.phone ?? 0;
  const contactForm = channelCounts.contact_form ?? 0;

  const modalOpen = actionCounts.modal_open ?? 0;
  const phoneReveal = actionCounts.phone_reveal ?? 0;
  const contactLink = actionCounts.contact_link_click ?? 0;
  const formStart = actionCounts.form_start ?? 0;

  const directClicks = eitaa + whatsapp;
  const conversions = directClicks + phone + contactForm;
  const intents = modalOpen + phoneReveal + contactLink + formStart;

  let assistedConversions = 0;
  let funnelDenominator = 0;

  if (placement === 'header') {
    assistedConversions = conversions;
    funnelDenominator = modalOpen;
  } else if (placement === 'contact_page') {
    assistedConversions = contactForm;
    funnelDenominator = formStart;
  } else if (
    placement === 'article_cta' ||
    placement === 'article_sidebar' ||
    placement === 'article_inline' ||
    placement === 'tool_page'
  ) {
    assistedConversions = phone + contactForm;
    funnelDenominator = phoneReveal + (modalOpen > 0 ? modalOpen : formStart);
  } else if (
    placement === 'home_hero' ||
    placement === 'home_bottom' ||
    placement === 'about_hero' ||
    placement === 'mobile_drawer'
  ) {
    assistedConversions = phone;
    funnelDenominator = phoneReveal;
  }

  return {
    placement,
    label: CTA_PLACEMENT_LABELS[placement],
    intents,
    conversions,
    directClicks,
    assistedConversions,
    funnelRatePercent:
      funnelDenominator > 0 ? calculateRatePercent(assistedConversions, funnelDenominator, 0) : null,
  };
}
