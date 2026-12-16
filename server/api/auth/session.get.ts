import { ADMIN_HINT_COOKIE_NAME } from '~/domain/auth';

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-cache, no-store, must-revalidate');
  const session = await getAdminSession(event);

  if (session.authenticated) {
    if (!getCookie(event, ADMIN_HINT_COOKIE_NAME)) {
      setAdminHintCookie(event, 2 * 60 * 60);
    }
  } else if (getCookie(event, ADMIN_HINT_COOKIE_NAME)) {
    clearAdminHintCookie(event);
  }

  return session;
});
