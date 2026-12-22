import { resolveArticleCtaCopy } from '~/core/ctaContent';
import { getRelatedTools } from '~/core/tools/registry';
import { buildToolBreadcrumbJsonLd, buildToolWebApplicationJsonLd } from '~/core/tools/schemaOrg';
import type { CtaConfig, ResolvedCtaCopy } from '~/domain/cta';
import type { ArchivePostsDto } from '~/domain/post';
import type { ToolMeta } from '~/domain/tools';

interface UseToolPageOptions {
  meta: ToolMeta;
  relatedCategorySlug?: string;
  ctaOverride?: CtaConfig | null;
  relatedToolsLimit?: number;
}

export function useToolPage(options: UseToolPageOptions) {
  const config = useRuntimeConfig();
  const route = useRoute();
  const analytics = useAnalytics();
  const inquiry = useContactInquiry();
  const { setActiveArticleCta, clearActiveArticleCta } = useActiveArticleCta();
  const siteSchemaConfig = useSiteSchemaConfig();

  const ctaCopy = computed<ResolvedCtaCopy>(() =>
    resolveArticleCtaCopy({
      ctaMode: 'auto',
      categorySlug: options.relatedCategorySlug ?? null,
      ctaOverride: options.ctaOverride ?? null,
    }),
  );

  const otherTools = computed(() =>
    getRelatedTools(options.meta.slug, options.relatedToolsLimit ?? 3),
  );

  usePageSeo({
    title: `${options.meta.title} | ${config.public.siteName}`,
    description: options.meta.description,
    pathname: options.meta.path,
    robots: options.meta.status === 'live' ? 'index, follow' : 'noindex, follow',
    extraJsonLd: [
      buildToolWebApplicationJsonLd(options.meta, siteSchemaConfig),
      buildToolBreadcrumbJsonLd(options.meta, siteSchemaConfig),
    ],
  });

  const {
    data: relatedPostsData,
    status: relatedPostsStatus,
    error: relatedPostsError,
    refresh: refreshRelatedPosts,
  } = useFetch<ArchivePostsDto>('/api/posts', {
    key: `tool-related-${options.meta.slug}`,
    query: {
      category: options.relatedCategorySlug ?? '',
      sort: 'popular',
      limit: 4,
    },
  });

  const isRelatedLoading = computed(() => relatedPostsStatus.value === 'pending');
  const relatedError = computed(() =>
    relatedPostsError.value ? 'خطا در بارگذاری مقالات مرتبط.' : null,
  );
  const relatedArticles = computed(() => relatedPostsData.value?.posts ?? []);

  const isTriageOpen = ref(false);
  let mountedPath: string | null = null;

  function openTriage(): void {
    inquiry.reset();
    isTriageOpen.value = true;
    analytics.trackCtaIntent('modal_open', 'tool_page');
  }

  function closeTriage(): void {
    isTriageOpen.value = false;
  }

  onMounted(() => {
    mountedPath = route.path;
    setActiveArticleCta({
      path: mountedPath,
      articleTitle: options.meta.shortTitle,
      ctaCopy: ctaCopy.value,
    });
  });

  onBeforeUnmount(() => {
    if (mountedPath) {
      clearActiveArticleCta(mountedPath);
    }
  });

  return {
    config,
    currentPath: computed(() => route.path),
    ctaCopy,
    otherTools,
    relatedArticles,
    isRelatedLoading,
    relatedError,
    refreshRelatedPosts,
    isTriageOpen,
    openTriage,
    closeTriage,
    inquiry,
    analytics,
  };
}
