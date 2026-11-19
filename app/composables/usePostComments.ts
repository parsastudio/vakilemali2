import { normalizeInput, normalizeText } from '~/core/normalize';
import { buildCommentTree } from '~/core/treeBuilder';
import {
  CreateCommentInputSchema,
  type CommentListResponseDto,
  type CommentTreeNode,
} from '~/domain/comment';

export interface CommentSubmitPayload {
  parentId: number | null;
  authorName: string;
  authorEmail: string;
  content: string;
}

export function usePostComments(
  postId: Ref<number | null>,
  initialData?: Ref<CommentListResponseDto | null | undefined>,
) {
  const flatComments = ref<CommentListResponseDto['comments']>(initialData?.value?.comments ?? []);
  const totalCount = ref(initialData?.value?.totalCount ?? 0);
  const isLoading = ref(false);
  const error = ref<string | null>(null);
  const isSubmitting = ref(false);
  const submitMessage = ref<{ success: boolean; text: string } | null>(null);

  const commentTree = computed<CommentTreeNode[]>(() => buildCommentTree(flatComments.value));

  if (initialData) {
    watch(
      () => initialData.value,
      (next) => {
        if (next) {
          flatComments.value = next.comments;
          totalCount.value = next.totalCount;
        }
      },
    );
  }

  async function fetchComments(): Promise<void> {
    if (!postId.value) return;
    isLoading.value = true;
    error.value = null;

    try {
      const res = await $fetch<CommentListResponseDto>(`/api/comments/post/${postId.value}`);
      flatComments.value = res.comments;
      totalCount.value = res.totalCount;
    } catch {
      error.value = 'خطا در بارگذاری دیدگاه‌ها. لطفاً مجدداً تلاش کنید.';
    } finally {
      isLoading.value = false;
    }
  }

  async function submitComment(payload: CommentSubmitPayload): Promise<boolean> {
    if (isSubmitting.value || !postId.value) {
      return false;
    }

    submitMessage.value = null;
    const normalized = {
      postId: postId.value,
      parentId: payload.parentId,
      authorName: normalizeInput(payload.authorName),
      authorEmail: normalizeInput(payload.authorEmail),
      content: normalizeText(payload.content),
    };

    const parsed = CreateCommentInputSchema.safeParse(normalized);
    if (!parsed.success) {
      submitMessage.value = {
        success: false,
        text: parsed.error.issues[0]?.message || 'لطفاً فیلدهای دیدگاه را به‌درستی تکمیل کنید.',
      };
      return false;
    }

    isSubmitting.value = true;
    try {
      const response = await $fetch<{ success: boolean; message: string }>('/api/comments', {
        method: 'POST',
        body: parsed.data,
      });
      submitMessage.value = {
        success: true,
        text: response.message,
      };
      return true;
    } catch (err: unknown) {
      const fetchErr = err as { data?: { message?: string } };
      submitMessage.value = {
        success: false,
        text: fetchErr?.data?.message || 'خطا در ثبت نظر. لطفاً دوباره تلاش کنید.',
      };
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  function clearSubmitMessage(): void {
    submitMessage.value = null;
  }

  return {
    commentTree,
    totalCount: readonly(totalCount),
    isLoading: readonly(isLoading),
    error: readonly(error),
    isSubmitting: readonly(isSubmitting),
    submitMessage: readonly(submitMessage),
    fetchComments,
    submitComment,
    clearSubmitMessage,
  };
}
