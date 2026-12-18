export default defineNitroPlugin((nitroApp) => {
  const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
  const timer = setInterval(() => {
    void sweepExpiredAnalyticsCache().catch(() => undefined);
  }, SIX_HOURS_MS);
  timer.unref?.();

  nitroApp.hooks.hook('close', () => {
    clearInterval(timer);
  });
});
