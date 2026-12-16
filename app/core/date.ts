import { isLeapJalaaliYear, isValidJalaaliDate, toGregorian } from 'jalaali-js';
import { toEnglishDigits } from '~/core/normalize';

const TEHRAN_TIMEZONE = 'Asia/Tehran';
export const BAR_ADMISSION_JALALI_YEAR = 1390;

export function formatUtcDateKey(utc: Date): string {
  const year = String(utc.getUTCFullYear()).padStart(4, '0');
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const tehranGregorianFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TEHRAN_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const tehranJalaliNumericFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  timeZone: TEHRAN_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const tehranJalaliLongFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  timeZone: TEHRAN_TIMEZONE,
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

const tehranJalaliTimeFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  timeZone: TEHRAN_TIMEZONE,
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const tehranJalaliMonthYearFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  timeZone: TEHRAN_TIMEZONE,
  year: 'numeric',
  month: 'long',
});

function toValidDate(input: Date | string | number): Date {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error('تاریخ نامعتبر است.');
  }
  return date;
}

export function getTehranDateKey(input: Date | string | number = new Date()): string {
  const date = toValidDate(input);
  return tehranGregorianFormatter.format(date);
}

export function formatJalaliDate(
  input: Date | string | number,
  options: { format?: 'numeric' | 'long'; includeTime?: boolean } = {},
): string {
  const date = toValidDate(input);
  if (options.includeTime) {
    return tehranJalaliTimeFormatter.format(date);
  }
  if (options.format === 'numeric') {
    return tehranJalaliNumericFormatter.format(date);
  }
  return tehranJalaliLongFormatter.format(date);
}

export function getJalaliYear(input: Date | string | number = new Date()): number {
  const date = toValidDate(input);
  const parts = tehranJalaliNumericFormatter.formatToParts(date);
  const year = Number(toEnglishDigits(parts.find((p) => p.type === 'year')?.value ?? ''));
  return Number.isFinite(year) && year > 0 ? year : 1405;
}

export function getPracticeYears(
  admissionJalaliYear = BAR_ADMISSION_JALALI_YEAR,
  now: Date | string | number = new Date(),
): number {
  return Math.max(1, getJalaliYear(now) - admissionJalaliYear);
}

export function getJalaliMonthBucket(input: Date | string | number): {
  key: string;
  label: string;
} {
  const date = toValidDate(input);
  const parts = tehranJalaliNumericFormatter.formatToParts(date);
  const year = toEnglishDigits(parts.find((p) => p.type === 'year')?.value ?? '1400');
  const month = toEnglishDigits(parts.find((p) => p.type === 'month')?.value ?? '01').padStart(2, '0');

  return {
    key: `${year}-${month}`,
    label: tehranJalaliMonthYearFormatter.format(date),
  };
}

export function isJalaliLeapYear(jy: number): boolean {
  return isLeapJalaaliYear(jy);
}

export function jalaliToGregorianDateKey(jalaliInput: string): string | null {
  const normalized = toEnglishDigits(jalaliInput).trim();
  const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(normalized);
  if (!match) return null;

  const jy = Number(match[1]);
  const jm = Number(match[2]);
  const jd = Number(match[3]);

  if (jy < 1300 || jy > 1500 || !isValidJalaaliDate(jy, jm, jd)) {
    return null;
  }

  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return `${String(gy).padStart(4, '0')}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}
