export default defineEventHandler(async (event) => {
  if (!isIsrEnabledForRuntime()) {
    return;
  }

  const method = event.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    return;
  }

  const url = getRequestURL(event);
  const cacheKey = classifyPublicPageForIsr(url.pathname, url.searchParams);
  if (!cacheKey) {
    return;
  }

  const cached = await getIsrHtmlPage(cacheKey);
  if (cached) {
    setResponseHeader(event, 'Content-Type', 'text/html; charset=utf-8');
    setResponseHeader(event, 'Cache-Control', 'public, max-age=0, must-revalidate');
    setResponseHeader(event, 'ETag', cached.etag);
    setResponseHeader(event, 'X-ISR-Cache', 'HIT');

    if (getHeader(event, 'if-none-match') === cached.etag) {
      setResponseStatus(event, 304);
      return '';
    }

    return cached.html;
  }

  event.context.isrTargetKey = cacheKey;
  setResponseHeader(event, 'X-ISR-Cache', 'MISS');
});
