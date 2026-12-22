<script setup lang="ts">
import { resolveArticleCtaCopy } from '~/core/ctaContent';

const config = useRuntimeConfig();
const route = useRoute();
const { isAuthenticated, isSubmitting, logout } = useAuth();
const { editPostId } = useCurrentEditPost();
const { activeArticleCta } = useActiveArticleCta();
const { badges, fetchBadges } = useAdminBadges();
const search = useSearch();
const analytics = useAnalytics();

watch(
  isAuthenticated,
  (authed) => {
    if (import.meta.client && authed) {
      void fetchBadges();
    }
  },
  { immediate: true },
);

analytics.startPageTracking();

const isSearchOpen = ref(false);
const isMobileMenuOpen = ref(false);
const isHeaderConnectOpen = ref(false);

const generalHeaderCtaCopy = resolveArticleCtaCopy({ ctaMode: 'general' });

const activeHeaderContext = computed(() =>
  activeArticleCta.value && activeArticleCta.value.path === route.path
    ? activeArticleCta.value
    : null,
);

const headerConnectCopy = computed(
  () => activeHeaderContext.value?.ctaCopy ?? generalHeaderCtaCopy,
);

function handleOpenHeaderConnect(): void {
  if (route.path === '/contact') {
    if (import.meta.client) {
      document.getElementById('contact-form')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
    return;
  }
  isHeaderConnectOpen.value = true;
  analytics.trackCtaIntent('modal_open', 'header');
}

function handleCloseSearch(): void {
  isSearchOpen.value = false;
  search.reset();
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-background text-foreground print:block print:min-h-0 print:bg-white">
    <ClientOnly>
      <LayoutAdminBar
        class="print:hidden"
        :authenticated="isAuthenticated"
        :edit-post-id="editPostId"
        :is-logging-out="isSubmitting"
        :current-path="route.path"
        :pending-comments="badges.pendingComments"
        :new-inquiries="badges.newInquiries"
        @logout="logout"
      />
    </ClientOnly>

    <LayoutSiteHeader
      class="print:hidden"
      :site-name="config.public.siteName"
      :lawyer-name="config.public.lawyerName"
      :current-path="route.path"
      @open-search="isSearchOpen = true"
      @open-menu="isMobileMenuOpen = true"
      @open-connect="handleOpenHeaderConnect"
    />

    <CtaQuickConnectModal
      :is-open="isHeaderConnectOpen"
      :cta-copy="headerConnectCopy"
      :article-title="activeHeaderContext?.articleTitle ?? null"
      :phone-number="config.public.lawyerPhone"
      :eitaa-id="config.public.eitaaId"
      :lawyer-name="config.public.lawyerName"
      @close="isHeaderConnectOpen = false"
      @track-cta="analytics.trackCta"
      @track-intent="analytics.trackCtaIntent"
    />

    <LayoutMobileDrawer
      :is-open="isMobileMenuOpen"
      :lawyer-phone="config.public.lawyerPhone"
      @close="isMobileMenuOpen = false"
      @track-cta="analytics.trackCta"
      @track-intent="analytics.trackCtaIntent"
    />

    <SearchOverlay
      :is-open="isSearchOpen"
      :query="search.query.value"
      :results="search.results.value"
      :is-loading="search.isLoading.value"
      :is-loading-more="search.isLoadingMore.value"
      :error="search.error.value"
      :has-more="search.hasMore.value"
      @close="handleCloseSearch"
      @update:query="search.setQuery"
      @load-more="search.loadMore"
      @retry="search.retry"
    />

    <main class="flex-1">
      <slot />
    </main>

    <LayoutSiteFooter
      class="print:hidden"
      :site-name="config.public.siteName"
      :lawyer-name="config.public.lawyerName"
      :lawyer-phone="config.public.lawyerPhone"
      @track-cta="analytics.trackCta"
    />
  </div>
</template>
