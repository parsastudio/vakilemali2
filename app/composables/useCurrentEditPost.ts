export function useCurrentEditPost() {
  const editPostId = useState<number | null>('current-edit-post-id', () => null);

  function setEditPostId(id: number | null): void {
    editPostId.value = id;
  }

  return {
    editPostId: readonly(editPostId),
    setEditPostId,
  };
}
