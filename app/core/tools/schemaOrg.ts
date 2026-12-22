import { normalizeBaseUrl, toAbsoluteUrl } from '~/core/routeUtils';
import type { SiteSchemaConfig } from '~/core/schemaOrg';
import type { ToolMeta } from '~/domain/tools';

export function buildToolsHubBreadcrumbJsonLd(
  config: SiteSchemaConfig,
): Record<string, unknown> {
  const cleanBase = normalizeBaseUrl(config.siteUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'صفحه اصلی',
        item: cleanBase,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'ابزارهای حقوقی',
        item: `${cleanBase}/tools`,
      },
    ],
  };
}

export function buildToolBreadcrumbJsonLd(
  tool: ToolMeta,
  config: SiteSchemaConfig,
): Record<string, unknown> {
  const cleanBase = normalizeBaseUrl(config.siteUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'صفحه اصلی',
        item: cleanBase,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'ابزارهای حقوقی',
        item: `${cleanBase}/tools`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: tool.shortTitle,
        item: toAbsoluteUrl(cleanBase, tool.path, '/tools'),
      },
    ],
  };
}

export function buildToolWebApplicationJsonLd(
  tool: ToolMeta,
  config: SiteSchemaConfig,
): Record<string, unknown> {
  const cleanBase = normalizeBaseUrl(config.siteUrl);
  const toolUrl = toAbsoluteUrl(cleanBase, tool.path, '/tools');

  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.title,
    description: tool.description,
    url: toolUrl,
    inLanguage: 'fa-IR',
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'All',
    isAccessibleForFree: true,
    dateModified: new Date(`${tool.lastReviewedIso}T00:00:00.000Z`).toISOString(),
    provider: {
      '@type': 'LegalService',
      name: `موسسه حقوقی ${config.siteName}`,
      url: cleanBase,
    },
    author: {
      '@type': 'Person',
      name: config.lawyerName,
      url: toAbsoluteUrl(cleanBase, '/about-us', '/about-us'),
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'IRR',
    },
  };
}
