export default defineNuxtRouteMiddleware(async () => {
  const nuxtApp = useNuxtApp();
  const { isAuthenticated, isHydrated, fetchSession } = useAuth();

  if (!isHydrated.value || import.meta.server || !nuxtApp.isHydrating) {
    await fetchSession(true);
  }

  if (isAuthenticated.value) {
    return navigateTo('/admin/statistics');
  }
});
