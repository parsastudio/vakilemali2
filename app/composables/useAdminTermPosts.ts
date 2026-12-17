import { useDebounceFn } from '@vueuse/core';
import type { SimplePostItemDto } from '~/domain/common';

export function useAdminTermPosts(
  termId: Ref<number | null>,
  options?: { onChanged?: () => void | Promise<void> },
) {
  const toast = useAdminToast();
  const { adminRequest } = useAdminApi();

  const connectedPosts = ref<SimplePostItemDto[]>([]);
  const isLoading = ref(false);
  const errorMessage = ref<string | null>(null);
  const searchText = ref('');
  const searchResults = ref<SimplePostItemDto[]>([]);
  const isSearching = ref(false);
  const isMutating = ref(false);

  async function fetchConnectedPosts(targetTermId: number): Promise<void> {
    isLoading.value = true;
    errorMessage.value = null;
    try {
      const res = await adminRequest<{ posts: SimplePostItemDto[] }>(
        `/api/admin/terms/${targetTermId}/posts`,
      );
      if (termId.value === targetTermId) {
        connectedPosts.value = res.posts;
      }
    } catch (err: unknown) {
      if (termId.value === targetTermId) {
        errorMessage.value = extractApiErrorMessage(err, 'خطا در دریافت نوشته‌های متصل.');
      }
    } finally {
      isLoading.value = false;
    }
  }

  function retryLoad(): Promise<void> {
    if (termId.value === null) return Promise.resolve();
    return fetchConnectedPosts(termId.value);
  }

  watch(
    termId,
    (id) => {
      searchText.value = '';
      searchResults.value = [];
      isSearching.value = false;
      errorMessage.value = null;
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
    } catch (err: unknown) {
      if (termId.value === currentTermId) {
        toast.error(extractApiErrorMessage(err, 'خطا در جستجوی نوشته‌ها.'));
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
    if (termId.value === null || isMutating.value) return;
    if (connectedPosts.value.some((p) => p.id === post.id)) return;

    isMutating.value = true;
    try {
      await adminRequest(`/api/admin/terms/${termId.value}/posts`, {
        method: 'POST',
        body: { postId: post.id },
      });
      connectedPosts.value = [post, ...connectedPosts.value];
      searchResults.value = [];
      searchText.value = '';
      toast.success('نوشته به این دسته‌بندی متصل شد.');
      await options?.onChanged?.();
    } catch (err: unknown) {
      toast.error(extractApiErrorMessage(err, 'خطا در اتصال نوشته.'));
    } finally {
      isMutating.value = false;
    }
  }

  async function detachPost(postId: number): Promise<void> {
    if (termId.value === null || isMutating.value) return;

    isMutating.value = true;
    try {
      await adminRequest(`/api/admin/terms/${termId.value}/posts/${postId}`, {
        method: 'DELETE',
      });
      connectedPosts.value = connectedPosts.value.filter((p) => p.id !== postId);
      toast.success('اتصال نوشته حذف شد.');
      await options?.onChanged?.();
    } catch (err: unknown) {
      toast.error(extractApiErrorMessage(err, 'خطا در حذف اتصال.'));
    } finally {
      isMutating.value = false;
    }
  }

  return {
    connectedPosts: readonly(connectedPosts),
    isLoading: readonly(isLoading),
    errorMessage: readonly(errorMessage),
    searchText: readonly(searchText),
    searchResults: readonly(searchResults),
    isSearching: readonly(isSearching),
    isMutating: readonly(isMutating),
    retryLoad,
    setSearchText,
    attachPost,
    detachPost,
  };
}
