export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:response', async (response, { event }) => {
    const targetKey = event.context.isrTargetKey;
    if (!targetKey || event.context.isrSkipSave || !isIsrEnabledForRuntime()) {
      return;
    }

    const statusCode = response.statusCode ?? event.node.res.statusCode ?? 200;
    if (statusCode !== 200) {
      return;
    }

    const rawContentType = response.headers?.['content-type'] ?? '';
    const contentType = Array.isArray(rawContentType) ? rawContentType.join(';') : String(rawContentType);
    if (!contentType.includes('text/html')) {
      return;
    }

    if (typeof response.body !== 'string' || response.body.length === 0) {
      return;
    }

    if (response.headers?.['set-cookie']) {
      return;
    }

    response.headers = {
      ...response.headers,
      'cache-control': CACHE_CONTROL_PUBLIC_REVALIDATE,
    };

    try {
      await saveIsrHtmlPage(targetKey, response.body);
    } catch (error) {
      logServerError('isr.html_save_failed', error, { key: targetKey });
    }
  });
});
