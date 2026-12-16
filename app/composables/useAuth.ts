import { LoginInputSchema, type LoginInput, type SessionDto } from '~/domain/auth';

export function useAuth() {
  const session = useState<SessionDto>('auth-session', () => ({
    authenticated: false,
    role: null,
  }));
  const isHydrated = useState<boolean>('auth-hydrated', () => false);
  const isSubmitting = useState<boolean>('auth-submitting', () => false);
  const authError = useState<string | null>('auth-error', () => null);

  const isAuthenticated = computed(() => session.value.authenticated && session.value.role === 'admin');

  async function fetchSession(force = false): Promise<SessionDto> {
    if (isHydrated.value && !force) {
      return session.value;
    }

    try {
      const requestFetch = useRequestFetch();
      const data = await requestFetch<SessionDto>('/api/auth/session');
      session.value = data;
      isHydrated.value = true;
      return data;
    } catch {
      session.value = { authenticated: false, role: null };
      isHydrated.value = true;
      return session.value;
    }
  }

  async function ensureSessionHydrated(): Promise<boolean> {
    const nuxtApp = useNuxtApp();
    if (!isHydrated.value || import.meta.server || !nuxtApp.isHydrating) {
      await fetchSession(true);
    }
    return isAuthenticated.value;
  }

  async function login(input: LoginInput): Promise<boolean> {
    if (isSubmitting.value) {
      return false;
    }

    authError.value = null;
    const parsed = LoginInputSchema.safeParse(input);
    if (!parsed.success) {
      authError.value = parsed.error.issues[0]?.message || 'لطفاً رمز عبور را وارد کنید.';
      return false;
    }

    isSubmitting.value = true;
    try {
      const result = await $fetch<SessionDto>('/api/auth/login', {
        method: 'POST',
        body: parsed.data,
      });
      session.value = result;
      isHydrated.value = true;
      clearNuxtData();
      await navigateTo('/admin/statistics');
      return true;
    } catch (error: unknown) {
      authError.value = extractApiErrorMessage(
        error,
        'خطا در برقراری ارتباط با سرور احراز هویت.',
      );
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  async function logout(): Promise<void> {
    if (isSubmitting.value) {
      return;
    }

    isSubmitting.value = true;
    try {
      await $fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      session.value = { authenticated: false, role: null };
      isHydrated.value = true;
      isSubmitting.value = false;
      clearNuxtData();
      await navigateTo('/');
    }
  }

  async function handleUnauthorized(): Promise<void> {
    session.value = { authenticated: false, role: null };
    isHydrated.value = true;
    clearNuxtData();
    if (useRoute().path !== '/login') {
      await navigateTo('/login');
    }
  }

  function markGuest(): void {
    session.value = { authenticated: false, role: null };
    isHydrated.value = true;
  }

  function clearError(): void {
    authError.value = null;
  }

  return {
    session: readonly(session),
    isAuthenticated,
    isHydrated: readonly(isHydrated),
    isSubmitting: readonly(isSubmitting),
    authError: readonly(authError),
    fetchSession,
    ensureSessionHydrated,
    markGuest,
    login,
    logout,
    handleUnauthorized,
    clearError,
  };
}
