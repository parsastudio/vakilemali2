import { normalizeInput } from '~/core/normalize';
import { LoginInputSchema } from '~/domain/auth';
import { setAdminAuthCookie, signAdminToken, getAdminPasswordHash } from '../../utils/auth';
import { toSessionDto } from '../../utils/dto';
import { verifyPassword } from '../../utils/password';
import { clearRateLimit, enforceRateLimit } from '../../utils/rateLimit';

export default defineEventHandler(async (event) => {
  await enforceRateLimit(event, {
    scope: 'admin-login',
    identifier: 'login',
    maxAttempts: 5,
    windowSeconds: 900,
    errorMessage: 'تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر دوباره تلاش کنید.',
  });

  const rawBody = await readBody<Record<string, unknown>>(event).catch(() => null);
  if (!rawBody || typeof rawBody !== 'object') {
    throw createError({
      statusCode: 400,
      message: 'بدنه درخواست نامعتبر است.',
    });
  }

  const normalizedPayload = {
    password: typeof rawBody.password === 'string' ? normalizeInput(rawBody.password) : '',
    rememberMe: Boolean(rawBody.rememberMe),
  };

  const parsed = LoginInputSchema.safeParse(normalizedPayload);
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || 'اطلاعات ورود نامعتبر است.',
    });
  }

  const storedHash = getAdminPasswordHash(event);
  const isValid = await verifyPassword(parsed.data.password, storedHash);
  if (!isValid) {
    throw createError({
      statusCode: 401,
      message: 'رمز عبور وارد شده اشتباه است.',
    });
  }

  await clearRateLimit(event, 'admin-login', 'login');
  const token = await signAdminToken(event, parsed.data.rememberMe);
  await setAdminAuthCookie(event, token, parsed.data.rememberMe);

  return toSessionDto(true);
});
