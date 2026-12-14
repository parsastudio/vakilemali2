import { stripHtmlToText } from '~/core/htmlProcessor';
import type { PostDetailDto } from '~/domain/post';
import type { TermPublicDto } from '~/domain/term';

export interface SiteSchemaConfig {
  siteUrl: string;
  siteName: string;
  lawyerName: string;
  lawyerPhone: string;
}

function toAbsoluteUrl(baseUrl: string, pathOrUrl: string | null | undefined, fallbackPath: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const candidate = pathOrUrl?.trim() || fallbackPath;
  if (/^https?:\/\//i.test(candidate)) {
    return candidate;
  }
  return `${cleanBase}${candidate.startsWith('/') ? '' : '/'}${candidate}`;
}

export function buildBlogPostingJsonLd(
  post: PostDetailDto,
  terms: TermPublicDto[],
  config: SiteSchemaConfig,
): Record<string, unknown> {
  const postUrl = toAbsoluteUrl(config.siteUrl, `/${encodeURI(post.slug)}`, '/');
  const imageUrl = toAbsoluteUrl(config.siteUrl, post.thumbnail, '/uploads/logo.webp');
  const logoUrl = toAbsoluteUrl(config.siteUrl, '/uploads/logo.webp', '/uploads/logo.webp');
  const cleanBody = stripHtmlToText(post.content, 2000);
  const description = post.excerpt?.trim() || stripHtmlToText(post.content, 160) || post.title;
  const primaryTerm = terms[0];

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    inLanguage: 'fa-IR',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': postUrl,
    },
    headline: post.title,
    description,
    image: {
      '@type': 'ImageObject',
      url: imageUrl,
      width: 1200,
      height: 630,
    },
    author: {
      '@type': 'Person',
      name: config.lawyerName,
      url: toAbsoluteUrl(config.siteUrl, '/about-us', '/about-us'),
    },
    publisher: {
      '@type': 'Organization',
      name: config.siteName,
      url: config.siteUrl,
      logo: {
        '@type': 'ImageObject',
        url: logoUrl,
        width: 600,
        height: 60,
      },
    },
    datePublished: new Date(post.createdAt).toISOString(),
    dateModified: new Date(post.updatedAt || post.createdAt).toISOString(),
    articleSection: primaryTerm ? primaryTerm.name : 'عمومی',
    keywords: terms.map((t) => t.name).join(', '),
    articleBody: cleanBody,
  };
}

export function buildBreadcrumbListJsonLd(
  postTitle: string,
  postSlug: string,
  primaryTerm: TermPublicDto | null,
  config: SiteSchemaConfig,
): Record<string, unknown> {
  const cleanBase = config.siteUrl.replace(/\/+$/, '');
  const items: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'صفحه اصلی',
      item: cleanBase,
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'مقالات',
      item: `${cleanBase}/articles`,
    },
  ];

  if (primaryTerm) {
    items.push({
      '@type': 'ListItem',
      position: items.length + 1,
      name: primaryTerm.name,
      item: `${cleanBase}/articles?category=${encodeURIComponent(primaryTerm.slug)}`,
    });
  }

  items.push({
    '@type': 'ListItem',
    position: items.length + 1,
    name: postTitle,
    item: `${cleanBase}/${encodeURIComponent(postSlug)}`,
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  };
}

export function buildLegalServiceJsonLd(config: SiteSchemaConfig): Record<string, unknown> {
  const cleanBase = config.siteUrl.replace(/\/+$/, '');
  const e164Phone = config.lawyerPhone.startsWith('0')
    ? `+98${config.lawyerPhone.slice(1)}`
    : config.lawyerPhone;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LegalService',
        '@id': `${cleanBase}/#organization`,
        name: `موسسه حقوقی ${config.siteName}`,
        url: cleanBase,
        logo: `${cleanBase}/uploads/logo.webp`,
        image: `${cleanBase}/uploads/lawyer-full.jpg`,
        description: 'مرکز تخصصی دعاوی ملکی، مالی و ارث در تهران',
        telephone: e164Phone,
        email: 'info@vakilemali.com',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'تهران',
          addressRegion: 'تهران',
          addressCountry: 'IR',
          streetAddress:
            'تهران، خیابان شریعتی، خروجی همت، روبروی پارک کوروش، نبش پیروز، ساختمان شریعتی، طبقه همکف، واحد ۴',
        },
        founder: {
          '@type': 'Person',
          '@id': `${cleanBase}/#attorney`,
          name: config.lawyerName,
          jobTitle: 'وکیل پایه یک دادگستری و مدیر موسسه',
          image: `${cleanBase}/uploads/lawyer-full.jpg`,
          knowsAbout: ['دعاوی ملکی', 'چک و سفته', 'تنظیم قرارداد', 'انحصار وراثت و ارث'],
        },
      },
    ],
  };
}
