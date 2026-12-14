import { CreateCommentInputSchema } from '~/domain/comment';

export interface CommentSubmitPayload {
  parentId: number | null;
  authorName: string;
  authorEmail: string;
  content: string;
}

export function usePostComments(postId: Ref<number | null>) {
  const isSubmitting = ref(false);
  const submitMessage = ref<{ success: boolean; text: string } | null>(null);

  async function submitComment(payload: CommentSubmitPayload): Promise<boolean> {
    if (isSubmitting.value || !postId.value) {
      return false;
    }

    submitMessage.value = null;
    const parsed = CreateCommentInputSchema.safeParse({
      postId: postId.value,
      ...payload,
    });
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
      submitMessage.value = {
        success: false,
        text: extractApiErrorMessage(err, 'خطا در ثبت نظر. لطفاً دوباره تلاش کنید.'),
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
    isSubmitting: readonly(isSubmitting),
    submitMessage: readonly(submitMessage),
    submitComment,
    clearSubmitMessage,
  };
}
