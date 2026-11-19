<script setup lang="ts">
import { Reply, User } from 'lucide-vue-next';
import { formatJalaliDate } from '~/core/date';
import type { CommentSubmitPayload } from '~/composables/usePostComments';
import type { CommentTreeNode } from '~/domain/comment';

const props = defineProps<{
  comment: CommentTreeNode;
  activeReplyId: number | null;
  isSubmitting: boolean;
  feedback: { success: boolean; text: string } | null;
}>();

const emit = defineEmits<{
  toggleReply: [commentId: number];
  cancelReply: [];
  submitReply: [payload: CommentSubmitPayload];
  clearFeedback: [];
}>();

const isReplyingHere = computed(() => props.activeReplyId === props.comment.id);
</script>

<template>
  <div
    class="rounded-2xl border border-border border-r-4 border-r-primary/60 bg-surface p-5 shadow-card"
    :class="comment.parentId ? 'mr-4 sm:mr-8 bg-surface-subtle/40' : ''"
  >
    <div class="mb-3 flex items-center justify-between border-b border-border pb-2.5">
      <div class="flex items-center gap-2">
        <div class="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
          <User class="h-4 w-4" />
        </div>
        <strong class="text-sm font-bold text-primary">{{ comment.authorName }}</strong>
      </div>
      <span class="text-xs text-muted-foreground">
        {{ formatJalaliDate(comment.createdAt, { format: 'long' }) }}
      </span>
    </div>

    <p class="mb-4 text-sm leading-7 text-foreground/90 text-justify">
      {{ comment.content }}
    </p>

    <div class="flex justify-end">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 text-xs font-bold text-accent transition-colors hover:text-primary"
        @click="emit('toggleReply', comment.id)"
      >
        <Reply class="h-4 w-4" />
        <span>{{ isReplyingHere ? 'بستن فرم پاسخ' : 'پاسخ به این نظر' }}</span>
      </button>
    </div>

    <div v-if="isReplyingHere" class="mt-4">
      <CommentsCommentForm
        :parent-id="comment.id"
        :is-submitting="isSubmitting"
        :feedback="feedback"
        @submit="emit('submitReply', $event)"
        @cancel-reply="emit('cancelReply')"
        @clear-feedback="emit('clearFeedback')"
      />
    </div>

    <div v-if="comment.replies.length > 0" class="mt-5 space-y-4 border-t border-border pt-5">
      <CommentsCommentItem
        v-for="reply in comment.replies"
        :key="reply.id"
        :comment="reply"
        :active-reply-id="activeReplyId"
        :is-submitting="isSubmitting"
        :feedback="feedback"
        @toggle-reply="emit('toggleReply', $event)"
        @cancel-reply="emit('cancelReply')"
        @submit-reply="emit('submitReply', $event)"
        @clear-feedback="emit('clearFeedback')"
      />
    </div>
  </div>
</template>
