import { LoginInputSchema } from '~/domain/auth';

export default defineEventHandler(async (event) => {
  await enforceRateLimit(event, {
    scope: 'admin-login',
    identifier: 'login',
    maxAttempts: 5,
    windowSeconds: 900,
    errorMessage: 'تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر دوباره تلاش کنید.',
  });

  const rawBody = await readJsonBody(event);
  const data = validateWithSchema(
    LoginInputSchema,
    { password: rawBody.password, rememberMe: Boolean(rawBody.rememberMe) },
    'اطلاعات ورود نامعتبر است.',
  );

  const storedHash = getAdminPasswordHash(event);
  const isValid = await verifyPassword(data.password, storedHash);
  if (!isValid) {
    logServerWarn('auth.login_failed', 'Invalid admin password attempt', {
      ip: resolveClientIp(event),
    });
    throw createError({
      statusCode: 401,
      message: 'رمز عبور وارد شده اشتباه است.',
    });
  }

  await clearRateLimit(event, 'admin-login', 'login');
  const token = await signAdminToken(event, data.rememberMe);
  await setAdminAuthCookie(event, token, data.rememberMe);

  logServerInfo('auth.login_succeeded', 'Admin logged in successfully', {
    ip: resolveClientIp(event),
    rememberMe: data.rememberMe,
  });

  return toSessionDto(true);
});
