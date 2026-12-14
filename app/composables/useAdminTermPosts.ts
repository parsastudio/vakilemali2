import type { SimplePostItemDto } from '~/domain/common';

export function useAdminTermPosts(termId: Ref<number | null>) {
  const toast = useAdminToast();
  const { adminRequest } = useAdminApi();

  const connectedPosts = ref<SimplePostItemDto[]>([]);
  const isLoading = ref(false);
  const searchText = ref('');
  const searchResults = ref<SimplePostItemDto[]>([]);
  const isSearching = ref(false);
  let timer: ReturnType<typeof setTimeout> | null = null;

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
      if (timer) clearTimeout(timer);
      if (id !== null) {
        void fetchConnectedPosts(id);
      } else {
        connectedPosts.value = [];
      }
    },
    { immediate: true },
  );

  function setSearchText(val: string): void {
    searchText.value = val;
    if (timer) clearTimeout(timer);
    if (termId.value === null || val.trim().length < 2) {
      searchResults.value = [];
      isSearching.value = false;
      return;
    }

    const currentTermId = termId.value;
    isSearching.value = true;
    timer = setTimeout(async () => {
      try {
        const res = await adminRequest<{ posts: SimplePostItemDto[] }>(
          '/api/admin/terms/search-posts',
          { query: { termId: currentTermId, q: val.trim() } },
        );
        searchResults.value = res.posts;
      } finally {
        isSearching.value = false;
      }
    }, 350);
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

  onBeforeUnmount(() => {
    if (timer) clearTimeout(timer);
  });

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
