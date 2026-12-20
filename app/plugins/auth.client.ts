import { ADMIN_HINT_COOKIE_NAME } from '~/domain/auth';

export default defineNuxtPlugin(async () => {
  const { isHydrated, fetchSession, markGuest } = useAuth();
  if (isHydrated.value) {
    return;
  }

  const adminHintCookie = useCookie<string | null>(ADMIN_HINT_COOKIE_NAME, {
    readonly: true,
    watch: false,
    decode: (value) => value ?? null,
  });
  if (adminHintCookie.value === '1') {
    await fetchSession();
  } else {
    markGuest();
  }
});
