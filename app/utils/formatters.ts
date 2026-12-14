export { formatJalaliDate } from '~/core/date';
export { formatPersianNumber, toPersianDigits } from '~/core/normalize';

export function extractApiErrorMessage(err: unknown, fallback: string): string {
  const fetchErr = err as { data?: { message?: string } } | null | undefined;
  return fetchErr?.data?.message || fallback;
}

export function cleanRouteQuery(
  params: Record<string, string | number | undefined | null>,
): Record<string, string> {
  const query: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query[key] = String(value);
    }
  }
  return query;
}
