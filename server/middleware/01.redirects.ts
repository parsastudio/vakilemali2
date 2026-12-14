import { isBypassedRoutePath, safeDecodeUriComponent } from '~/core/routeUtils';

const LEGACY_STATIC_REDIRECTS: Record<string, string> = {
  '/مدارک-لازم-برای-انحصار-وراثت-و-مراحل-قا': '/مراحل-و-مدارک-لازم-برای-انحصار-وراثت',
  '/articles/مراحل-شکایت-چک-برگشتی': '/articles/صفر-تا-صد-شکایت-چک',
};

export default defineEventHandler(async (event) => {
  const rawPath = getRequestURL(event).pathname;
  if (isBypassedRoutePath(rawPath)) {
    return;
  }

  const decodedPath = safeDecodeUriComponent(rawPath);

  const staticTarget = LEGACY_STATIC_REDIRECTS[decodedPath];
  if (staticTarget) {
    return sendRedirect(event, encodeURI(staticTarget), 301);
  }

  if (decodedPath.startsWith('/wp-content/uploads/')) {
    const assetPath = decodedPath.slice('/wp-content/uploads/'.length);
    return sendRedirect(event, encodeURI(`/uploads/${assetPath}`), 301);
  }
});
