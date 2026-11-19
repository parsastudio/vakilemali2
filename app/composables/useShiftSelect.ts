import { computeShiftRangeSelection } from '~/core/shiftSelect';

export function useShiftSelect(orderedIds: Ref<readonly number[]>) {
  const selectedIds = ref<number[]>([]);
  const lastSelectedId = ref<number | null>(null);

  const isAllSelected = computed(
    () => orderedIds.value.length > 0 && selectedIds.value.length === orderedIds.value.length,
  );

  function isSelected(id: number): boolean {
    return selectedIds.value.includes(id);
  }

  function handleSelect(id: number, shiftKey = false): void {
    const { nextSelected, nextLastId } = computeShiftRangeSelection(
      orderedIds.value,
      selectedIds.value,
      lastSelectedId.value,
      id,
      shiftKey,
    );
    selectedIds.value = nextSelected;
    lastSelectedId.value = nextLastId;
  }

  function toggleAll(checked: boolean): void {
    selectedIds.value = checked ? [...orderedIds.value] : [];
    lastSelectedId.value = null;
  }

  function clearSelection(): void {
    selectedIds.value = [];
    lastSelectedId.value = null;
  }

  return {
    selectedIds: readonly(selectedIds),
    isAllSelected,
    isSelected,
    handleSelect,
    toggleAll,
    clearSelection,
  };
}
