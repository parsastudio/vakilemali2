import { useDebounceFn } from '@vueuse/core';

export function useDebouncedAutocomplete<T>(
  fetcher: (query: string) => Promise<T[]>,
  options: {
    minLength?: number;
    delayMs?: number;
    onError?: (err: unknown) => void;
  } = {},
) {
  const minLength = options.minLength ?? 2;
  const delayMs = options.delayMs ?? 350;

  const query = ref('');
  const results = ref<T[]>([]) as Ref<T[]>;
  const isSearching = ref(false);
  const isOpen = ref(false);

  const runSearch = useDebounceFn(async (expectedQuery: string) => {
    if (query.value.trim() !== expectedQuery) {
      return;
    }
    try {
      const items = await fetcher(expectedQuery);
      if (query.value.trim() === expectedQuery) {
        results.value = items;
      }
    } catch (err: unknown) {
      if (query.value.trim() === expectedQuery) {
        options.onError?.(err);
      }
    } finally {
      if (query.value.trim() === expectedQuery) {
        isSearching.value = false;
      }
    }
  }, delayMs);

  function setQuery(nextValue: string): void {
    query.value = nextValue;
    const trimmed = nextValue.trim();
    if (trimmed.length < minLength) {
      results.value = [];
      isOpen.value = false;
      isSearching.value = false;
      return;
    }
    isSearching.value = true;
    isOpen.value = true;
    void runSearch(trimmed);
  }

  function reset(): void {
    query.value = '';
    results.value = [];
    isOpen.value = false;
    isSearching.value = false;
  }

  function close(): void {
    isOpen.value = false;
  }

  return {
    query: readonly(query),
    results: readonly(results),
    isSearching: readonly(isSearching),
    isOpen: readonly(isOpen),
    setQuery,
    reset,
    close,
  };
}
