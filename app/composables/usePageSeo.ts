import { buildCanonicalUrl } from '~/core/routeUtils';
import { buildLegalServiceJsonLd, type SiteSchemaConfig } from '~/core/schemaOrg';

interface PageSeoOptions {
  title: MaybeRefOrGetter<string>;
  description: MaybeRefOrGetter<string>;
  pathname: MaybeRefOrGetter<string>;
  queryParams?: MaybeRefOrGetter<Record<string, string | number | undefined | null> | undefined>;
  ogType?: 'website' | 'article';
  ogImage?: MaybeRefOrGetter<string | null | undefined>;
  robots?: MaybeRefOrGetter<string | undefined>;
  includeLegalServiceSchema?: boolean;
  extraJsonLd?: MaybeRefOrGetter<Array<Record<string, unknown>>>;
}

export function useSiteSchemaConfig(): SiteSchemaConfig {
  const config = useRuntimeConfig();
  return {
    siteUrl: config.public.siteUrl,
    siteName: config.public.siteName,
    lawyerName: config.public.lawyerName,
    lawyerPhone: config.public.lawyerPhone,
  };
}

export function usePageSeo(options: PageSeoOptions): void {
  const config = useRuntimeConfig();
  const siteSchemaConfig = useSiteSchemaConfig();

  const canonicalUrl = computed(() =>
    buildCanonicalUrl(
      config.public.siteUrl,
      toValue(options.pathname),
      options.queryParams ? toValue(options.queryParams) : undefined,
    ),
  );

  const resolvedOgImage = computed(() => {
    const raw = (options.ogImage ? toValue(options.ogImage) : null)?.trim() || '/lawyer-full.jpg';
    return /^https?:\/\//i.test(raw)
      ? raw
      : buildCanonicalUrl(config.public.siteUrl, raw);
  });

  useSeoMeta({
    title: () => toValue(options.title),
    description: () => toValue(options.description),
    ...(options.robots ? { robots: () => toValue(options.robots) } : {}),
    ogTitle: () => toValue(options.title),
    ogDescription: () => toValue(options.description),
    ogUrl: () => canonicalUrl.value,
    ogSiteName: config.public.siteName,
    ogLocale: 'fa_IR',
    ogType: options.ogType ?? 'website',
    ogImage: () => resolvedOgImage.value,
    twitterCard: 'summary_large_image',
    twitterTitle: () => toValue(options.title),
    twitterDescription: () => toValue(options.description),
    twitterImage: () => resolvedOgImage.value,
  });

  useHead(() => {
    const jsonLdList: Array<Record<string, unknown>> = [];
    if (options.includeLegalServiceSchema) {
      jsonLdList.push(buildLegalServiceJsonLd(siteSchemaConfig));
    }
    if (options.extraJsonLd) {
      jsonLdList.push(...toValue(options.extraJsonLd));
    }

    return {
      link: [{ rel: 'canonical', href: canonicalUrl.value }],
      script: jsonLdList.map((schemaObj) => ({
        type: 'application/ld+json',
        innerHTML: JSON.stringify(schemaObj),
      })),
    };
  });
}
