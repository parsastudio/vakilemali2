import { ADMIN_HINT_COOKIE_NAME } from '~/domain/auth';

export default defineNuxtPlugin((nuxtApp) => {
  const { isAuthenticated, isHydrated, fetchSession, markGuest } = useAuth();

  function syncClientAuth(): void {
    if (isAuthenticated.value) {
      setAdminHintStorage(true);
      if (!hasAdminHintCookie()) {
        void fetchSession(true);
      }
      return;
    }

    if (hasAnyAdminHint()) {
      void fetchSession(true);
    } else if (!isHydrated.value) {
      markGuest();
    }
  }

  onNuxtReady(() => {
    syncClientAuth();
  });

  nuxtApp.hook('page:finish', () => {
    if (!isHydrated.value && hasAnyAdminHint()) {
      void fetchSession(true);
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== ADMIN_HINT_COOKIE_NAME) return;
    if (event.newValue === '1') {
      void fetchSession(true);
    } else {
      markGuest();
    }
  });
});
