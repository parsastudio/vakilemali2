export default defineNuxtPlugin(async () => {
  const { isHydrated, fetchSession } = useAuth();
  if (!isHydrated.value) {
    await fetchSession();
  }
});
