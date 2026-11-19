<script setup lang="ts">
import { toPersianDigits } from '~/core/normalize';
import type { CommentSubmitPayload } from '~/composables/usePostComments';
import type { CommentTreeNode } from '~/domain/comment';

const props = defineProps<{
  comments: readonly CommentTreeNode[];
  totalCount: number;
  isLoading: boolean;
  error: string | null;
  isSubmitting: boolean;
  submitMessage: { success: boolean; text: string } | null;
}>();

const emit = defineEmits<{
  retry: [];
  submit: [payload: CommentSubmitPayload];
  clearFeedback: [];
}>();

const activeReplyId = ref<number | null>(null);

function handleToggleReply(id: number): void {
  activeReplyId.value = activeReplyId.value === id ? null : id;
}

function handleSubmit(payload: CommentSubmitPayload): void {
  emit('submit', payload);
}

watch(
  () => props.submitMessage,
  (next) => {
    if (next?.success) {
      activeReplyId.value = null;
    }
  },
);
</script>

<template>
  <section id="comments" class="rounded-2xl border border-border bg-surface-subtle/50 p-5 sm:p-8">
    <h2 class="mb-6 border-b-2 border-secondary/30 pb-3 text-2xl font-bold text-primary">
      نظرات حقوقی ({{ toPersianDigits(totalCount) }})
    </h2>

    <CommentsCommentForm
      v-if="activeReplyId === null"
      :parent-id="null"
      :is-submitting="isSubmitting"
      :feedback="submitMessage"
      @submit="handleSubmit"
      @clear-feedback="emit('clearFeedback')"
    />

    <div class="mt-8 space-y-5">
      <div v-if="isLoading" class="space-y-4">
        <div v-for="i in 2" :key="i" class="h-32 animate-pulse rounded-2xl bg-surface p-5" />
      </div>

      <UiAppErrorState
        v-else-if="error"
        :message="error"
        @retry="emit('retry')"
      />

      <UiAppEmptyState
        v-else-if="comments.length === 0"
        title="هنوز دیدگاهی ثبت نشده است"
        description="اولین پرسش یا نظر حقوقی را در این صفحه ثبت کنید."
      />

      <template v-else>
        <CommentsCommentItem
          v-for="comment in comments"
          :key="comment.id"
          :comment="comment"
          :active-reply-id="activeReplyId"
          :is-submitting="isSubmitting"
          :feedback="submitMessage"
          @toggle-reply="handleToggleReply"
          @cancel-reply="activeReplyId = null"
          @submit-reply="handleSubmit"
          @clear-feedback="emit('clearFeedback')"
        />
      </template>
    </div>
  </section>
</template>
