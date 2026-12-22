export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('error', (error, { event }) => {
    const statusCode =
      typeof error === 'object' && error !== null && 'statusCode' in error
        ? Number((error as { statusCode?: unknown }).statusCode)
        : 500;

    if (Number.isFinite(statusCode) && statusCode >= 400 && statusCode < 500) {
      return;
    }

    logServerError('http.unhandled_error', error, {
      method: event?.method ?? 'UNKNOWN',
      path: event ? getRequestURL(event).pathname : 'unknown',
      statusCode: Number.isFinite(statusCode) ? statusCode : 500,
    });
  });
});
