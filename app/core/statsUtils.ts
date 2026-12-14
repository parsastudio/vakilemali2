import {
  formatJalaliDate,
  getJalaliMonthBucket,
  getTehranDateKey,
  jalaliToGregorianDateKey,
} from '~/core/date';
import { toPersianDigits } from '~/core/normalize';
import type { ContentTrendPoint, StatsPeriod, TrafficTrendPoint } from '~/domain/stats';

export interface ResolvedStatsRange {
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

  const y = String(utcDate.getUTCFullYear()).padStart(4, '0');
  const m = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDateKeysInDays(startKey: string, endKey: string): number {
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
    startDate = shiftTehranDateKey(tehranToday, -7);
  } else if (period === 'month') {
    startDate = shiftTehranDateKey(tehranToday, -30);
  } else if (period === 'year') {
    startDate = shiftTehranDateKey(tehranToday, -365);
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

export function mergeDailyTrafficTrends(
  primaryRows: ReadonlyArray<{ viewDate: string; views: number }>,
  secondaryRows: ReadonlyArray<{ viewDate: string; views: number }>,
): TrafficTrendPoint[] {
  const byDate = new Map<string, number>();

  for (const row of primaryRows) {
    byDate.set(row.viewDate, (byDate.get(row.viewDate) ?? 0) + row.views);
  }
  for (const row of secondaryRows) {
    byDate.set(row.viewDate, (byDate.get(row.viewDate) ?? 0) + row.views);
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, views]) => ({
      dateKey,
      jalaliLabel: formatShortJalaliDayMonth(dateKey),
      views,
    }));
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
