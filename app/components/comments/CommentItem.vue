<script setup lang="ts">
import { Reply, ShieldCheck, User } from 'lucide-vue-next';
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
    class="rounded-xl border p-5"
    :class="
      comment.isOfficialReply
        ? 'mr-4 border-accent/50 border-r-2 border-r-accent bg-accent/5 sm:mr-8'
        : comment.parentId
          ? 'mr-4 border-border border-r-2 border-r-primary/40 bg-surface-subtle/50 sm:mr-8'
          : 'border-border bg-surface'
    "
  >
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
      <div class="flex flex-wrap items-center gap-2">
        <div
          class="flex h-8 w-8 items-center justify-center rounded-full"
          :class="
            comment.isOfficialReply
              ? 'bg-primary text-accent'
              : 'bg-primary/10 text-primary'
          "
        >
          <ShieldCheck v-if="comment.isOfficialReply" class="h-4 w-4" />
          <User v-else class="h-4 w-4" />
        </div>
        <strong class="text-sm font-bold text-primary">{{ comment.authorName }}</strong>
        <span
          v-if="comment.isOfficialReply"
          class="rounded-md border border-accent/40 bg-surface px-2 py-0.5 text-[11px] font-bold text-accent-text"
        >
          پاسخ وکیل پایه یک
        </span>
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
        class="inline-flex items-center gap-1.5 text-xs font-bold text-accent-text transition-colors hover:text-primary"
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
