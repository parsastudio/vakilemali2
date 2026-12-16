import { useDebounceFn } from '@vueuse/core';
import type { SimplePostItemDto } from '~/domain/common';

export function useAdminTermPosts(termId: Ref<number | null>) {
  const toast = useAdminToast();
  const { adminRequest } = useAdminApi();

  const connectedPosts = ref<SimplePostItemDto[]>([]);
  const isLoading = ref(false);
  const searchText = ref('');
  const searchResults = ref<SimplePostItemDto[]>([]);
  const isSearching = ref(false);

  async function fetchConnectedPosts(targetTermId: number): Promise<void> {
    isLoading.value = true;
    try {
      const res = await adminRequest<{ posts: SimplePostItemDto[] }>(
        `/api/admin/terms/${targetTermId}/posts`,
      );
      connectedPosts.value = res.posts;
    } finally {
      isLoading.value = false;
    }
  }

  watch(
    termId,
    (id) => {
      searchText.value = '';
      searchResults.value = [];
      isSearching.value = false;
      if (id !== null) {
        void fetchConnectedPosts(id);
      } else {
        connectedPosts.value = [];
      }
    },
    { immediate: true },
  );

  const debouncedSearchPosts = useDebounceFn(async (currentTermId: number, query: string) => {
    if (termId.value !== currentTermId || searchText.value.trim() !== query) {
      return;
    }
    try {
      const res = await adminRequest<{ posts: SimplePostItemDto[] }>(
        '/api/admin/terms/search-posts',
        { query: { termId: currentTermId, q: query } },
      );
      if (termId.value === currentTermId && searchText.value.trim() === query) {
        searchResults.value = res.posts;
      }
    } finally {
      isSearching.value = false;
    }
  }, 350);

  function setSearchText(val: string): void {
    searchText.value = val;
    const trimmed = val.trim();
    if (termId.value === null || trimmed.length < 2) {
      searchResults.value = [];
      isSearching.value = false;
      return;
    }

    isSearching.value = true;
    void debouncedSearchPosts(termId.value, trimmed);
  }

  async function attachPost(post: SimplePostItemDto): Promise<void> {
    if (termId.value === null) return;
    try {
      await adminRequest(`/api/admin/terms/${termId.value}/posts`, {
        method: 'POST',
        body: { postId: post.id },
      });
      connectedPosts.value = [post, ...connectedPosts.value];
      searchResults.value = [];
      searchText.value = '';
      toast.success('نوشته به این دسته‌بندی متصل شد.');
    } catch {
      toast.error('خطا در اتصال نوشته.');
    }
  }

  async function detachPost(postId: number): Promise<void> {
    if (termId.value === null) return;
    try {
      await adminRequest(`/api/admin/terms/${termId.value}/posts/${postId}`, {
        method: 'DELETE',
      });
      connectedPosts.value = connectedPosts.value.filter((p) => p.id !== postId);
      toast.success('اتصال نوشته حذف شد.');
    } catch {
      toast.error('خطا در حذف اتصال.');
    }
  }

  return {
    connectedPosts: readonly(connectedPosts),
    isLoading: readonly(isLoading),
    searchText: readonly(searchText),
    searchResults: readonly(searchResults),
    isSearching: readonly(isSearching),
    setSearchText,
    attachPost,
    detachPost,
  };
}
