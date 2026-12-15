<script setup lang="ts">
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
  openTriage: [];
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
  <section id="comments" class="border-t border-border pt-10">
    <h2 class="mb-4 text-xl font-bold text-primary sm:text-2xl">
      دیدگاه‌ها و نظرات درباره این مطلب ({{ toPersianDigits(totalCount) }})
    </h2>

    <div class="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle/70 px-4 py-3 text-xs leading-6 text-muted-foreground">
      <span>
        بخش دیدگاه‌ها ویژه نظرات و سوالات عمومی است؛ لطفاً از درج جزئیات پرونده و اسناد محرمانه خودداری کنید.
      </span>
      <button
        type="button"
        class="shrink-0 font-bold text-accent-text hover:text-primary"
        @click="emit('openTriage')"
      >
        ارزیابی محرمانه پرونده ←
      </button>
    </div>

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

      <template v-else-if="comments.length > 0">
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
