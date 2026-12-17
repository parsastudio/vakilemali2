import { useClipboard } from '@vueuse/core';

export function useKeyedClipboard(copiedDuring = 2000) {
  const { copy, copied } = useClipboard({ copiedDuring });
  const activeKey = ref<string | number | null>(null);

  function copyValue(text: string, key: string | number = 'default'): void {
    activeKey.value = key;
    void copy(text);
  }

  function isCopied(key: string | number = 'default'): boolean {
    return copied.value && activeKey.value === key;
  }

  return {
    copyValue,
    isCopied,
  };
}
