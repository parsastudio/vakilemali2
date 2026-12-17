export function useOutOfRangePageRedirect<T extends { pagination: { totalPages: number } }>(
  data: Ref<T | null | undefined>,
  status: Ref<string>,
  currentPage: Ref<number>,
  goToPage: (page: number) => void,
): void {
  watch(
    [data, status, currentPage],
    ([nextData, nextStatus, page]) => {
      if (!import.meta.client || nextStatus === 'pending' || !nextData) return;
      const totalPages = nextData.pagination.totalPages;
      if (page > 1 && (totalPages === 0 || page > totalPages)) {
        goToPage(Math.max(1, totalPages));
      }
    },
    { immediate: true },
  );
}
