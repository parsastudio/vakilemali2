export default defineNitroPlugin((nitroApp) => {
  const ONE_HOUR_MS = 60 * 60 * 1000;
  const timer = setInterval(() => {
    void sweepExpiredAnalyticsCache()
      .then((removed) => {
        if (removed > 0) {
          logServerInfo('cache.cleanup_completed', 'Expired cache entries swept', { removed });
        }
      })
      .catch((error) => {
        logServerError('cache.cleanup_failed', error);
      });
  }, ONE_HOUR_MS);
  timer.unref?.();

  nitroApp.hooks.hook('close', () => {
    clearInterval(timer);
  });
});
