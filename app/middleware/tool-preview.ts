import { getLiveTools, getToolBySlug } from '~/core/tools/registry';

export default defineNuxtRouteMiddleware(async (to) => {
  const cleanPath = to.path.replace(/\/+$/, '') || '/';
  const isHub = cleanPath === '/tools';
  const slug = isHub ? null : cleanPath.slice('/tools/'.length);
  const tool = slug && !slug.includes('/') ? getToolBySlug(slug) : null;

  const isPubliclyLive = isHub ? getLiveTools().length > 0 : tool?.status === 'live';
  if (isPubliclyLive) {
    return;
  }

  if (import.meta.server) {
    const ssrEvent = useRequestEvent();
    if (ssrEvent) {
      ssrEvent.context.isrSkipSave = true;
    }
    useResponseHeader('Cache-Control').value = 'private, no-cache, no-store, must-revalidate';
    useResponseHeader('X-Robots-Tag').value = 'noindex, nofollow';
  }

  const { ensureSessionHydrated } = useAuth();
  const isAdmin = await ensureSessionHydrated();
  if (!isAdmin) {
    throw createError({
      statusCode: 404,
      statusMessage: 'صفحه مورد نظر یافت نشد.',
      fatal: true,
    });
  }
});
