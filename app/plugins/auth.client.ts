import { ADMIN_HINT_COOKIE_NAME } from '~/domain/auth';

function hasAdminHintCookie(): boolean {
  return document.cookie
    .split(';')
    .some((part) => part.trim() === `${ADMIN_HINT_COOKIE_NAME}=1`);
}

export default defineNuxtPlugin(async () => {
  const { isHydrated, fetchSession, markGuest } = useAuth();
  if (isHydrated.value) {
    return;
  }

  if (hasAdminHintCookie()) {
    await fetchSession(true);
  } else {
    markGuest();
  }
});
