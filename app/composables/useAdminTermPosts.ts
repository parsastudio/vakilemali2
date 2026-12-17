import type { SimplePostItemDto } from '~/domain/common';

export function useAdminTermPosts(
  termId: Ref<number | null>,
  options?: { onChanged?: () => void | Promise<void> },
) {
  const toast = useAdminToast();
  const { adminRequest, run } = useAdminMutation();

  const connectedPosts = ref<SimplePostItemDto[]>([]);
  const isLoading = ref(false);
  const errorMessage = ref<string | null>(null);

  const search = useDebouncedAutocomplete<SimplePostItemDto>(
    async (query) => {
      if (termId.value === null) return [];
      const res = await adminRequest<{ posts: SimplePostItemDto[] }>(
        '/api/admin/terms/search-posts',
        { query: { termId: termId.value, q: query } },
      );
      return res.posts;
    },
    {
      onError: (err) => toast.error(extractApiErrorMessage(err, 'خطا در جستجوی نوشته‌ها.')),
    },
  );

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
      search.reset();
      errorMessage.value = null;
      if (id !== null) {
        void fetchConnectedPosts(id);
      } else {
        connectedPosts.value = [];
      }
    },
    { immediate: true },
  );

  function setSearchText(val: string): void {
    if (termId.value === null) {
      search.reset();
      return;
    }
    search.setQuery(val);
  }

  async function attachPost(post: SimplePostItemDto): Promise<void> {
    if (termId.value === null) return;
    if (connectedPosts.value.some((p) => p.id === post.id)) return;
    const targetTermId = termId.value;

    await run(
      () =>
        adminRequest<{ success: boolean }>(`/api/admin/terms/${targetTermId}/posts`, {
          method: 'POST',
          body: { postId: post.id },
        }),
      {
        fallbackError: 'خطا در اتصال نوشته.',
        successMessage: 'نوشته به این دسته‌بندی متصل شد.',
        onSuccess: async () => {
          connectedPosts.value = [post, ...connectedPosts.value];
          search.reset();
          await options?.onChanged?.();
        },
      },
    );
  }

  async function detachPost(postId: number): Promise<void> {
    if (termId.value === null) return;
    const targetTermId = termId.value;

    await run(
      () =>
        adminRequest<{ success: boolean }>(`/api/admin/terms/${targetTermId}/posts/${postId}`, {
          method: 'DELETE',
        }),
      {
        fallbackError: 'خطا در حذف اتصال.',
        successMessage: 'اتصال نوشته حذف شد.',
        onSuccess: async () => {
          connectedPosts.value = connectedPosts.value.filter((p) => p.id !== postId);
          await options?.onChanged?.();
        },
      },
    );
  }

  return {
    connectedPosts: readonly(connectedPosts),
    isLoading: readonly(isLoading),
    errorMessage: readonly(errorMessage),
    searchText: search.query,
    searchResults: search.results,
    isSearching: search.isSearching,
    retryLoad,
    setSearchText,
    attachPost,
    detachPost,
  };
}
