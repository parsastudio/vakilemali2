export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:response', async (response, { event }) => {
    const targetKey = event.context.isrTargetKey;
    if (!targetKey || !isIsrEnabledForRuntime()) {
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

    response.headers = {
      ...response.headers,
      'cache-control': 'public, max-age=0, must-revalidate',
      'x-isr-cache': 'MISS',
    };

    await saveIsrHtmlPage(targetKey, response.body);
  });
});
