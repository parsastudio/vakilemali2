import { describe, expect, it } from 'vitest';
import {
  aggregateJalaliContentTrend,
  formatShortJalaliDayMonth,
  resolveStatsDateRange,
  shiftTehranDateKey,
} from '~/core/statsUtils';

describe('core/statsUtils', () => {
  it('shifts Tehran date keys cleanly across month and year boundaries', () => {
    expect(shiftTehranDateKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftTehranDateKey('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('resolves predefined and custom Jalali date ranges accurately', () => {
    const fixedNow = new Date('2026-03-20T21:00:00.000Z'); // 2026-03-21 in Tehran (1405/01/01)
    const todayRange = resolveStatsDateRange('today', undefined, undefined, fixedNow);
    expect(todayRange.startDate).toBe('2026-03-21');
    expect(todayRange.endDate).toBe('2026-03-21');

    const yesterdayRange = resolveStatsDateRange('yesterday', undefined, undefined, fixedNow);
    expect(yesterdayRange.startDate).toBe('2026-03-20');
    expect(yesterdayRange.endDate).toBe('2026-03-20');

    const customRange = resolveStatsDateRange('custom', '۱۴۰۵/۰۱/۱۰', '۱۴۰۵/۰۱/۰۱', fixedNow);
    expect(customRange.startDate).toBe('2026-03-21');
    expect(customRange.endDate).toBe('2026-03-30');
  });

  it('aggregates post creation dates into sorted Jalali monthly buckets', () => {
    const points = aggregateJalaliContentTrend([
      new Date('2026-04-25T10:00:00.000Z'),
      new Date('2026-03-21T10:00:00.000Z'),
      new Date('2026-03-25T10:00:00.000Z'),
    ]);

    expect(points).toHaveLength(2);
    expect(points[0]?.key).toBe('1405-01');
    expect(points[0]?.count).toBe(2);
    expect(points[1]?.key).toBe('1405-02');
    expect(points[1]?.count).toBe(1);
    expect(formatShortJalaliDayMonth('2026-03-21')).toBe('۰۱/۰۱');
  });
});
