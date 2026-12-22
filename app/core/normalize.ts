const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (char) => String(PERSIAN_DIGITS.indexOf(char)))
    .replace(/[٠-٩]/g, (char) => String(ARABIC_DIGITS.indexOf(char)));
}

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

export function formatPersianNumber(value: number | string): string {
  const num = Number(value);
  return Number.isFinite(num) ? toPersianDigits(num.toLocaleString('en-US')) : toPersianDigits(value);
}

export function normalizeText(input: string): string {
  return input
    .normalize('NFKC')
    .replace(/\u200B/g, '')
    .trim();
}

export function normalizeInput(input: string): string {
  return toEnglishDigits(normalizeText(input));
}

export function normalizePhoneNumber(input: string): string {
  const digits = toEnglishDigits(input).replace(/\D/g, '');
  if (digits.startsWith('0098') && digits.length === 14) {
    return `0${digits.slice(4)}`;
  }
  if (digits.startsWith('98') && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  if (digits.startsWith('9') && digits.length === 10) {
    return `0${digits}`;
  }
  return digits;
}

export function toIranianE164Digits(phoneNumber: string): string {
  const digits = toEnglishDigits(phoneNumber).replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    return `98${digits.slice(1)}`;
  }
  if (digits.startsWith('0098') && digits.length === 14) {
    return digits.slice(2);
  }
  return digits;
}

export function escapeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, '\\$&');
}

export function normalizeSlug(input: string, maxLength = 60): string {
  const normalized = normalizeInput(input)
    .toLowerCase()
    .slice(0, maxLength)
    .replace(/\s+/g, '-')
    .replace(/[^\w\u0600-\u06FF-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  return normalized;
}
