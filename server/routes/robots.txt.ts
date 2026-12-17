import { normalizeBaseUrl } from '~/core/routeUtils';

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event);
  const baseUrl = normalizeBaseUrl(config.public.siteUrl || 'https://vakilemali.com');

  setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8');
  setResponseHeader(event, 'Cache-Control', 'public, max-age=86400');

  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /login',
    'Disallow: /api/',
    'Disallow: /*?*sort=random*',
    'Disallow: /*?*q=*',
    'Disallow: /*?*utm_*',
    'Disallow: /*?*gclid=*',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
});
