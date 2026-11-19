import { normalizeText } from '~/core/normalize';
import type { PostSearchResultDto } from '~/domain/post';

export function useSearch() {
  const query = ref('');
  const results = ref<PostSearchResultDto[]>([]);
  const isLoading = ref(false);
  const isLoadingMore = ref(false);
  const error = ref<string | null>(null);
  const page = ref(1);
  const hasMore = ref(false);

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let activeRequestToken = 0;

  async function executeSearch(targetPage: number): Promise<void> {
    const cleanQuery = normalizeText(query.value);
    if (cleanQuery.length < 2) {
      results.value = [];
      hasMore.value = false;
      error.value = null;
      return;
    }

    const requestToken = ++activeRequestToken;
    if (targetPage === 1) {
      isLoading.value = true;
    } else {
      isLoadingMore.value = true;
    }
    error.value = null;

    try {
      const response = await $fetch<{ posts: PostSearchResultDto[] }>('/api/posts/search', {
        query: {
          q: cleanQuery,
          page: targetPage,
          limit: 20,
        },
      });

      if (requestToken !== activeRequestToken) {
        return;
      }

      if (targetPage === 1) {
        results.value = response.posts;
      } else {
        results.value = [...results.value, ...response.posts];
      }
      hasMore.value = response.posts.length === 20;
      page.value = targetPage;
    } catch {
      if (requestToken === activeRequestToken) {
        error.value = 'خطا در جستجوی مقالات. لطفاً دوباره تلاش کنید.';
      }
    } finally {
      if (requestToken === activeRequestToken) {
        isLoading.value = false;
        isLoadingMore.value = false;
      }
    }
  }

  function setQuery(nextQuery: string): void {
    query.value = nextQuery;
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }

    const clean = normalizeText(nextQuery);
    if (clean.length < 2) {
      activeRequestToken++;
      results.value = [];
      hasMore.value = false;
      error.value = null;
      isLoading.value = false;
      return;
    }

    isLoading.value = true;
    debounceTimer = setTimeout(() => {
      executeSearch(1);
    }, 400);
  }

  function loadMore(): void {
    if (isLoading.value || isLoadingMore.value || !hasMore.value) {
      return;
    }
    executeSearch(page.value + 1);
  }

  function retry(): void {
    executeSearch(1);
  }

  function reset(): void {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    activeRequestToken++;
    query.value = '';
    results.value = [];
    page.value = 1;
    hasMore.value = false;
    error.value = null;
    isLoading.value = false;
    isLoadingMore.value = false;
  }

  return {
    query: readonly(query),
    results: readonly(results),
    isLoading: readonly(isLoading),
    isLoadingMore: readonly(isLoadingMore),
    error: readonly(error),
    hasMore: readonly(hasMore),
    setQuery,
    loadMore,
    retry,
    reset,
  };
}
