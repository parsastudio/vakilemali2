import { ADMIN_HINT_COOKIE_NAME } from '~/domain/auth';

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', CACHE_CONTROL_PRIVATE_NO_STORE);
  const { session, remainingMaxAge } = await getAdminSessionWithExpiry(event);

  if (session.authenticated) {
    setAdminHintCookie(event, remainingMaxAge ?? 2 * 60 * 60);
  } else if (getCookie(event, ADMIN_HINT_COOKIE_NAME)) {
    clearAdminHintCookie(event);
  }

  return session;
});
