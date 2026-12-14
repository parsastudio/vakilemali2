<script setup lang="ts">
const config = useRuntimeConfig();
const route = useRoute();
const { isAuthenticated, isSubmitting, logout } = useAuth();
const { editPostId } = useCurrentEditPost();
const search = useSearch();
const analytics = useAnalytics();

analytics.startPageTracking();

const isSearchOpen = ref(false);
const isMobileMenuOpen = ref(false);

function handleCloseSearch(): void {
  isSearchOpen.value = false;
  search.reset();
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-background text-foreground">
    <ClientOnly>
      <LayoutAdminBar
        :authenticated="isAuthenticated"
        :edit-post-id="editPostId"
        :is-logging-out="isSubmitting"
        :current-path="route.path"
        @logout="logout"
      />
    </ClientOnly>

    <LayoutSiteHeader
      :site-name="config.public.siteName"
      :lawyer-name="config.public.lawyerName"
      :lawyer-phone="config.public.lawyerPhone"
      :current-path="route.path"
      @open-search="isSearchOpen = true"
      @open-menu="isMobileMenuOpen = true"
      @track-cta="analytics.trackCta"
    />

    <LayoutMobileDrawer
      :is-open="isMobileMenuOpen"
      :lawyer-phone="config.public.lawyerPhone"
      @close="isMobileMenuOpen = false"
      @track-cta="analytics.trackCta"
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
      :site-name="config.public.siteName"
      :lawyer-name="config.public.lawyerName"
      :lawyer-phone="config.public.lawyerPhone"
      @track-cta="analytics.trackCta"
    />
  </div>
</template>
