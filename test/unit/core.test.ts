import { describe, expect, it } from 'vitest';
import {
  normalizeInput,
  normalizePhoneNumber,
  normalizeSlug,
  toEnglishDigits,
  toPersianDigits,
} from '~/core/normalize';
import {
  BAR_ADMISSION_JALALI_YEAR,
  formatJalaliDate,
  getJalaliMonthBucket,
  getJalaliYear,
  getPracticeYears,
  getTehranDateKey,
  isJalaliLeapYear,
  jalaliToGregorianDateKey,
} from '~/core/date';

describe('core/normalize', () => {
  it('converts Persian and Arabic digits to English', () => {
    expect(toEnglishDigits('۰۹۱۲۳۴۵۶۷۸۹')).toBe('09123456789');
    expect(toEnglishDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
  });

  it('converts ASCII digits to Persian', () => {
    expect(toPersianDigits(1405)).toBe('۱۴۰۵');
  });

  it('normalizes Unicode NFKC, zero-width spaces, digits and trims', () => {
    expect(normalizeInput('  \u200B۱۲۳۴  ')).toBe('1234');
  });

  it('normalizes Iranian mobile numbers', () => {
    expect(normalizePhoneNumber('۰۹۰۰-۲۴۵-۰۰۹۰')).toBe('09002450090');
    expect(normalizePhoneNumber('+989123456789')).toBe('09123456789');
    expect(normalizePhoneNumber('00989123456789')).toBe('09123456789');
  });

  it('generates SEO-friendly slug within maxLength', () => {
    expect(normalizeSlug('مراحل و مدارک انحصار وراثت!', 60)).toBe('مراحل-و-مدارک-انحصار-وراثت');
    expect(normalizeSlug('   Check  Bounce  2026  ', 60)).toBe('check-bounce-2026');
    expect(normalizeSlug('a'.repeat(80), 60)).toHaveLength(60);
  });
});

describe('core/date (Asia/Tehran)', () => {
  it('computes Tehran date key accurately across UTC midnight boundary', () => {
    // 2026-03-20T21:00:00Z is 2026-03-21 00:30:00 in Asia/Tehran (+03:30)
    const utcLateNight = new Date('2026-03-20T21:00:00.000Z');
    expect(getTehranDateKey(utcLateNight)).toBe('2026-03-21');
  });

  it('formats Jalali date and month bucket in Tehran timezone', () => {
    const nowruzUtc = new Date('2026-03-20T21:00:00.000Z');
    const numeric = toEnglishDigits(formatJalaliDate(nowruzUtc, { format: 'numeric' }));
    expect(numeric).toBe('1405/01/01');

    const bucket = getJalaliMonthBucket(nowruzUtc);
    expect(bucket.key).toBe('1405-01');
  });

  it('validates Jalali leap years and converts Jalali dates to Gregorian', () => {
    expect(isJalaliLeapYear(1403)).toBe(true);
    expect(isJalaliLeapYear(1404)).toBe(false);

    expect(jalaliToGregorianDateKey('۱۴۰۵/۰۱/۰۱')).toBe('2026-03-21');
    expect(jalaliToGregorianDateKey('1403/12/30')).toBe('2025-03-20');
    expect(jalaliToGregorianDateKey('1404/12/30')).toBeNull();
    expect(jalaliToGregorianDateKey('invalid')).toBeNull();
  });

  it('computes Jalali year and dynamic practice years from bar admission', () => {
    expect(getJalaliYear(new Date('2026-03-20T21:00:00.000Z'))).toBe(1405);
    expect(
      getPracticeYears(BAR_ADMISSION_JALALI_YEAR, new Date('2026-12-15T10:00:00.000Z')),
    ).toBe(15);
  });
});
