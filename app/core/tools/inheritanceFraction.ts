import { toPersianDigits } from '~/core/normalize';
import type { SerializedFraction } from '~/domain/tools/inheritance';

export interface Rational {
  readonly n: bigint;
  readonly d: bigint;
}

export const ZERO: Rational = { n: 0n, d: 1n };
export const ONE: Rational = { n: 1n, d: 1n };

export function absBigInt(value: bigint): bigint {
  return value < 0n ? -value : value;
}

export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const temp = x % y;
    x = y;
    y = temp;
  }
  return x === 0n ? 1n : x;
}

export function makeRational(n: bigint | number, d: bigint | number = 1n): Rational {
  const num = typeof n === 'bigint' ? n : BigInt(n);
  const den = typeof d === 'bigint' ? d : BigInt(d);
  if (den === 0n) {
    throw new Error('مخرج کسر نمی‌تواند صفر باشد.');
  }
  if (num === 0n) {
    return ZERO;
  }
  const sign = den < 0n ? -1n : 1n;
  const normalizedNum = num * sign;
  const normalizedDen = den * sign;
  const g = gcdBigInt(normalizedNum, normalizedDen);
  return {
    n: normalizedNum / g,
    d: normalizedDen / g,
  };
}

export function addR(a: Rational, b: Rational): Rational {
  if (a.n === 0n) return b;
  if (b.n === 0n) return a;
  return makeRational(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function subR(a: Rational, b: Rational): Rational {
  if (b.n === 0n) return a;
  return makeRational(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function mulR(a: Rational, b: Rational): Rational {
  if (a.n === 0n || b.n === 0n) return ZERO;
  return makeRational(a.n * b.n, a.d * b.d);
}

export function divR(a: Rational, b: Rational): Rational {
  if (b.n === 0n) {
    throw new Error('تقسیم بر صفر مجاز نیست.');
  }
  if (a.n === 0n) return ZERO;
  return makeRational(a.n * b.d, a.d * b.n);
}

export function cmpR(a: Rational, b: Rational): -1 | 0 | 1 {
  const lhs = a.n * b.d;
  const rhs = b.n * a.d;
  if (lhs < rhs) return -1;
  if (lhs > rhs) return 1;
  return 0;
}

export function isPositiveR(a: Rational): boolean {
  return a.n > 0n;
}

export function serializeR(a: Rational): SerializedFraction {
  return { n: a.n.toString(), d: a.d.toString() };
}

export function sumR(items: readonly Rational[]): Rational {
  return items.reduce((acc, item) => addR(acc, item), ZERO);
}

export function rationalToPercent(a: Rational, decimals = 2): number {
  if (a.n === 0n) return 0;
  const factor = 10 ** decimals;
  const scaled = (a.n * BigInt(100 * factor) + a.d / 2n) / a.d;
  return Number(scaled) / factor;
}

export function mulBigIntByRationalRounded(amount: bigint, share: Rational): bigint {
  if (amount <= 0n || share.n <= 0n) return 0n;
  return (amount * share.n + share.d / 2n) / share.d;
}

export function formatSerializedFractionFa(fraction: SerializedFraction): string {
  if (fraction.n === '0') return '۰';
  if (fraction.d === '1') return toPersianDigits(fraction.n);
  return `${toPersianDigits(fraction.n)}/${toPersianDigits(fraction.d)}`;
}

export function formatBigIntGroupedFa(raw: bigint | string): string {
  const digits = (typeof raw === 'bigint' ? raw.toString() : raw).replace(/[^\d]/g, '') || '0';
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return toPersianDigits(grouped);
}
