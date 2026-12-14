export default defineNuxtRouteMiddleware(async () => {
  const { ensureSessionHydrated } = useAuth();
  if (await ensureSessionHydrated()) {
    return navigateTo('/admin/statistics');
  }
});
