export default defineNuxtRouteMiddleware(async () => {
  const { isAuthenticated, isHydrated, fetchSession } = useAuth();
  if (!isHydrated.value) {
    await fetchSession();
  }

  if (isAuthenticated.value) {
    return navigateTo('/admin/statistics');
  }
});
