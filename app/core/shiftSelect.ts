export function computeShiftRangeSelection(
  orderedIds: readonly number[],
  currentSelected: readonly number[],
  lastSelectedId: number | null,
  targetId: number,
  shiftKey: boolean,
): { nextSelected: number[]; nextLastId: number } {
  if (!shiftKey || lastSelectedId === null || !orderedIds.includes(lastSelectedId)) {
    const exists = currentSelected.includes(targetId);
    const nextSelected = exists
      ? currentSelected.filter((id) => id !== targetId)
      : [...currentSelected, targetId];
    return { nextSelected, nextLastId: targetId };
  }

  const startIndex = orderedIds.indexOf(lastSelectedId);
  const endIndex = orderedIds.indexOf(targetId);
  if (startIndex === -1 || endIndex === -1) {
    return { nextSelected: [...currentSelected, targetId], nextLastId: targetId };
  }

  const low = Math.min(startIndex, endIndex);
  const high = Math.max(startIndex, endIndex);
  const rangeIds = orderedIds.slice(low, high + 1);
  const merged = Array.from(new Set([...currentSelected, ...rangeIds]));

  return {
    nextSelected: merged,
    nextLastId: targetId,
  };
}
