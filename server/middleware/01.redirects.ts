import {
  isBypassedRoutePath,
  resolveTrailingSlashRedirect,
  safeDecodeUriComponent,
} from '~/core/routeUtils';

const LEGACY_BRAND_ASSET_REDIRECTS: Record<string, string> = {
  '/uploads/logo.webp': '/logo.svg',
  '/logo.webp': '/logo.svg',
  '/uploads/lawyer-full.jpg': '/lawyer-full.jpg',
  '/uploads/lawyer-avatar.webp': '/lawyer-avatar.webp',
};

const LEGACY_STATIC_REDIRECTS: Record<string, string> = {
  '/مدارک-لازم-برای-انحصار-وراثت-و-مراحل-قا': '/مراحل-و-مدارک-لازم-برای-انحصار-وراثت',
  '/articles/مراحل-شکایت-چک-برگشتی': '/صفر-تا-صد-شکایت-چک',
};

export default defineEventHandler(async (event) => {
  const requestUrl = getRequestURL(event);
  const rawPath = requestUrl.pathname;
  const brandAssetTarget = LEGACY_BRAND_ASSET_REDIRECTS[rawPath];
  if (brandAssetTarget) {
    return sendRedirect(event, brandAssetTarget, 301);
  }

  if (isBypassedRoutePath(rawPath)) {
    return;
  }

  const trailingSlashTarget = resolveTrailingSlashRedirect(
    rawPath,
    requestUrl.search,
    LEGACY_STATIC_REDIRECTS,
  );
  if (trailingSlashTarget) {
    return sendRedirect(event, trailingSlashTarget, 301);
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
