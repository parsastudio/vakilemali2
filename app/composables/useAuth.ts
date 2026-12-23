import {
  ADMIN_HINT_COOKIE_NAME,
  LoginInputSchema,
  SessionDtoSchema,
  type LoginInput,
  type SessionDto,
} from '~/domain/auth';

let clientInFlightSession: Promise<SessionDto> | null = null;

export function setAdminHintStorage(enabled: boolean): void {
  if (!import.meta.client) return;
  try {
    if (enabled) {
      localStorage.setItem(ADMIN_HINT_COOKIE_NAME, '1');
    } else {
      localStorage.removeItem(ADMIN_HINT_COOKIE_NAME);
    }
  } catch {
    // Ignore storage access errors in restricted browsers
  }
}

export function hasAdminHintCookie(): boolean {
  if (!import.meta.client) return false;
  try {
    return document.cookie.split(';').some((part) => {
      const trimmed = part.trim();
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex === -1) return false;
      const name = trimmed.slice(0, eqIndex).trim();
      const value = trimmed.slice(eqIndex + 1).trim();
      return name === ADMIN_HINT_COOKIE_NAME && (value === '1' || value === '"1"');
    });
  } catch {
    return false;
  }
}

export function hasAdminHintStorage(): boolean {
  if (!import.meta.client) return false;
  try {
    return localStorage.getItem(ADMIN_HINT_COOKIE_NAME) === '1';
  } catch {
    return false;
  }
}

export function hasAnyAdminHint(): boolean {
  return hasAdminHintCookie() || hasAdminHintStorage();
}

export function useAuth() {
  const session = useState<SessionDto>('auth-session', () => ({
    authenticated: false,
    role: null,
  }));
  const isHydrated = useState<boolean>('auth-hydrated', () => false);
  const isSubmitting = useState<boolean>('auth-submitting', () => false);
  const authError = useState<string | null>('auth-error', () => null);

  const isAuthenticated = computed(() => session.value.authenticated && session.value.role === 'admin');

  async function executeSessionFetch(): Promise<SessionDto> {
    const requestFetch = import.meta.server ? useRequestFetch() : null;
    try {
      const raw = requestFetch
        ? await requestFetch<unknown>('/api/auth/session')
        : await $fetch<unknown>('/api/auth/session', {
            credentials: 'include',
            cache: 'no-store',
          });
      const parsed = SessionDtoSchema.safeParse(raw);
      if (!parsed.success) {
        return session.value;
      }

      session.value = parsed.data;
      isHydrated.value = true;
      setAdminHintStorage(parsed.data.authenticated && parsed.data.role === 'admin');
      return parsed.data;
    } catch {
      if (import.meta.server) {
        session.value = { authenticated: false, role: null };
        isHydrated.value = true;
      }
      return session.value;
    }
  }

  async function fetchSession(force = false): Promise<SessionDto> {
    if (isHydrated.value && !force) {
      return session.value;
    }

    if (import.meta.client) {
      if (clientInFlightSession) {
        return clientInFlightSession;
      }
      const pending = executeSessionFetch().finally(() => {
        clientInFlightSession = null;
      });
      clientInFlightSession = pending;
      return pending;
    }

    return executeSessionFetch();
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
      setAdminHintStorage(result.authenticated && result.role === 'admin');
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
      setAdminHintStorage(false);
      clearNuxtData();
      await navigateTo('/');
    }
  }

  async function handleUnauthorized(): Promise<void> {
    session.value = { authenticated: false, role: null };
    isHydrated.value = true;
    setAdminHintStorage(false);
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
