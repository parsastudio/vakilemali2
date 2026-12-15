import { toEnglishDigits } from '~/core/normalize';

const TEHRAN_TIMEZONE = 'Asia/Tehran';
export const BAR_ADMISSION_JALALI_YEAR = 1390;

const JALALI_BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
  2192, 2262, 2324, 2394, 2456, 3178,
] as const;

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
  let jp: number = JALALI_BREAKS[0];
  let jump = 0;

  for (let i = 1; i < JALALI_BREAKS.length; i++) {
    const jm = JALALI_BREAKS[i];
    if (jm === undefined) continue;
    jump = jm - jp;
    if (jy < jm) break;
    jp = jm;
  }

  let n = jy - jp;
  if (jump - n < 6) {
    n = n - jump + Math.floor((jump + 4) / 33) * 33;
  }

  let leap = (((n + 1) % 33) - 1) % 4;
  if (leap === -1) leap = 4;
  return leap === 0;
}

function resolveJalaliMarchStart(jy: number): { gy: number; march: number } {
  const gy = jy + 621;
  let leapJ = -14;
  let jp: number = JALALI_BREAKS[0];

  for (let i = 1; i < JALALI_BREAKS.length; i++) {
    const jmBreak = JALALI_BREAKS[i];
    if (jmBreak === undefined) continue;
    const jump = jmBreak - jp;
    if (jy < jmBreak) {
      const n = jy - jp;
      leapJ = leapJ + Math.floor(n / 33) * 8 + Math.floor(((n % 33) + 3) / 4);
      if (jump % 33 === 4 && jump - n === 4) {
        leapJ += 1;
      }
      const leapG =
        Math.floor(gy / 4) - Math.floor((Math.floor(gy / 100) + 1) * 3 / 4) - 150;
      const march = 20 + leapJ - leapG;
      return { gy, march };
    }
    leapJ = leapJ + Math.floor(jump / 33) * 8 + Math.floor((jump % 33) / 4);
    jp = jmBreak;
  }

  throw new Error('سال شمسی خارج از محدوده مجاز است.');
}

export function jalaliToGregorianDateKey(jalaliInput: string): string | null {
  const normalized = toEnglishDigits(jalaliInput).trim();
  const match = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(normalized);
  if (!match) return null;

  const jy = Number(match[1]);
  const jm = Number(match[2]);
  const jd = Number(match[3]);

  if (jy < 1300 || jy > 1500 || jm < 1 || jm > 12 || jd < 1) return null;

  const maxDays = jm <= 6 ? 31 : jm <= 11 ? 30 : isJalaliLeapYear(jy) ? 30 : 29;
  if (jd > maxDays) return null;

  const { gy, march } = resolveJalaliMarchStart(jy);
  const dayOffset = (jm - 1) * 31 - Math.floor(jm / 7) * (jm - 7) + (jd - 1);
  const utc = new Date(Date.UTC(gy, 2, march + dayOffset));
  return formatUtcDateKey(utc);
}
