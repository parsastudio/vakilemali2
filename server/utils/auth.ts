import type { H3Event } from 'h3';
import { SignJWT, jwtVerify } from 'jose';
import { ADMIN_HINT_COOKIE_NAME, type SessionDto } from '~/domain/auth';
import { toSessionDto } from '#server/utils/dto';

const AUTH_COOKIE_NAME = 'vakilemali_admin_token';

function getAuthSecretBytes(event: H3Event): Uint8Array {
  const config = useRuntimeConfig(event);
  const rawSecret = config.adminAuthSecret || process.env.NUXT_ADMIN_AUTH_SECRET || '';
  if (rawSecret.length < 32) {
    throw createError({
      statusCode: 500,
      message: 'پیکربندی امنیتی سرور (NUXT_ADMIN_AUTH_SECRET) ناقص است.',
    });
  }
  return new TextEncoder().encode(rawSecret);
}

export function getAdminPasswordHash(event: H3Event): string {
  const config = useRuntimeConfig(event);
  const hash = config.adminPasswordHash || process.env.NUXT_ADMIN_PASSWORD_HASH || '';
  if (!hash) {
    throw createError({
      statusCode: 500,
      message: 'هش رمز عبور مدیریت (NUXT_ADMIN_PASSWORD_HASH) تنظیم نشده است.',
    });
  }
  return hash;
}

export async function signAdminToken(event: H3Event, rememberMe: boolean): Promise<string> {
  const secret = getAuthSecretBytes(event);
  const expirationTime = rememberMe ? '30d' : '2h';

  return new SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expirationTime)
    .sign(secret);
}

function getAdminCookieOptions(httpOnly: boolean, maxAge?: number) {
  return {
    httpOnly,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
}

export function setAdminHintCookie(event: H3Event, maxAge?: number): void {
  setCookie(event, ADMIN_HINT_COOKIE_NAME, '1', getAdminCookieOptions(false, maxAge));
}

export function clearAdminHintCookie(event: H3Event): void {
  deleteCookie(event, ADMIN_HINT_COOKIE_NAME, getAdminCookieOptions(false));
}

export async function setAdminAuthCookie(
  event: H3Event,
  token: string,
  rememberMe: boolean,
): Promise<void> {
  const maxAge = rememberMe ? 30 * 24 * 60 * 60 : 2 * 60 * 60;
  setCookie(event, AUTH_COOKIE_NAME, token, getAdminCookieOptions(true, maxAge));
  setAdminHintCookie(event, maxAge);
}

export function clearAdminAuthCookie(event: H3Event): void {
  deleteCookie(event, AUTH_COOKIE_NAME, getAdminCookieOptions(true));
  clearAdminHintCookie(event);
}

export async function getAdminSessionWithExpiry(
  event: H3Event,
): Promise<{ session: SessionDto; remainingMaxAge: number | null }> {
  const token = getCookie(event, AUTH_COOKIE_NAME);
  if (!token) {
    return { session: toSessionDto(false), remainingMaxAge: null };
  }

  let secret: Uint8Array;
  try {
    secret = getAuthSecretBytes(event);
  } catch (error) {
    logServerError('auth.secret_misconfigured', error);
    return { session: toSessionDto(false), remainingMaxAge: null };
  }

  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
    if (payload.role === 'admin') {
      const nowSeconds = Math.floor(Date.now() / 1000);
      const remainingMaxAge =
        typeof payload.exp === 'number' && payload.exp > nowSeconds
          ? Math.max(1, payload.exp - nowSeconds)
          : null;
      return { session: toSessionDto(true), remainingMaxAge };
    }
    return { session: toSessionDto(false), remainingMaxAge: null };
  } catch {
    return { session: toSessionDto(false), remainingMaxAge: null };
  }
}

export async function getAdminSession(event: H3Event): Promise<SessionDto> {
  const { session } = await getAdminSessionWithExpiry(event);
  return session;
}

export async function requireAdmin(event: H3Event): Promise<void> {
  const session = await getAdminSession(event);
  if (!session.authenticated) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: 'برای دسترسی به این بخش باید وارد حساب مدیریت شوید.',
    });
  }
}
