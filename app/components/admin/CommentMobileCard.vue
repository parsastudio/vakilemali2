<script setup lang="ts">
import { CheckCircle, Clock, Loader2, Pencil, Reply, ShieldAlert, Trash2 } from 'lucide-vue-next';
import { COMMENT_STATUS_META } from '~/core/adminMeta';
import type { AdminCommentItemDto, CommentStatus } from '~/domain/commentAdmin';

const props = withDefaults(
  defineProps<{
    comment: AdminCommentItemDto;
    selected: boolean;
    isUpdating?: boolean;
  }>(),
  {
    isUpdating: false,
  },
);

const emit = defineEmits<{
  toggleSelect: [id: number, shiftKey: boolean];
  reply: [comment: AdminCommentItemDto];
  edit: [comment: AdminCommentItemDto];
  delete: [id: number];
  changeStatus: [id: number, status: CommentStatus];
}>();

const statusMeta = computed(() => COMMENT_STATUS_META[props.comment.status]);

function handleCheckboxClick(e: MouseEvent): void {
  if (e.shiftKey && typeof window !== 'undefined') {
    window.getSelection()?.removeAllRanges();
  }
  const target = e.currentTarget as HTMLInputElement;
  emit('toggleSelect', props.comment.id, e.shiftKey);
  void nextTick(() => {
    target.checked = props.selected;
  });
}
</script>

<template>
  <div class="space-y-3 p-4" :class="selected ? 'bg-primary/5' : ''">
    <div class="flex items-start justify-between gap-2">
      <div class="flex items-center gap-2.5 select-none">
        <input
          type="checkbox"
          :checked="selected"
          :aria-label="`انتخاب دیدگاه ${comment.authorName}`"
          class="h-4 w-4 cursor-pointer accent-primary"
          @click="handleCheckboxClick"
        >
        <div>
          <p class="text-sm font-bold text-foreground">{{ comment.authorName }}</p>
          <p class="text-[11px] text-muted-foreground">
            {{ formatJalaliDate(comment.createdAt, { format: 'numeric' }) }}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-1">
        <button type="button" class="rounded-lg p-1.5 text-primary" @click="emit('reply', comment)">
          <Reply class="h-4 w-4" />
        </button>
        <button type="button" class="rounded-lg p-1.5 text-warning" @click="emit('edit', comment)">
          <Pencil class="h-4 w-4" />
        </button>
        <button type="button" class="rounded-lg p-1.5 text-destructive" @click="emit('delete', comment.id)">
          <Trash2 class="h-4 w-4" />
        </button>
      </div>
    </div>

    <div
      v-if="comment.parentId !== null && comment.parentContentSnippet"
      class="rounded-lg border-r-2 border-r-accent bg-surface-subtle px-2.5 py-1.5 text-[11px] text-muted-foreground"
    >
      <span class="font-bold text-primary">در پاسخ به {{ comment.parentAuthorName || 'دیدگاه قبلی' }}:</span>
      <span> «{{ comment.parentContentSnippet }}»</span>
    </div>

    <p class="text-sm leading-relaxed text-foreground/90">{{ comment.content }}</p>

    <div class="flex items-center justify-between gap-2 text-xs">
      <NuxtLink :to="`/${comment.postSlug}`" class="max-w-[60%] truncate font-bold text-primary-light">
        {{ comment.postTitle }}
      </NuxtLink>
      <span
        class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-bold"
        :class="statusMeta.classes"
      >
        <Loader2 v-if="isUpdating" class="h-3 w-3 animate-spin" />
        <span>{{ statusMeta.label }}</span>
      </span>
    </div>

    <div class="flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5 text-xs">
      <button
        v-if="comment.status !== 'approved'"
        type="button"
        :disabled="isUpdating"
        class="inline-flex items-center gap-1 rounded-lg border border-success-border bg-success-surface px-2.5 py-1 font-bold text-success disabled:opacity-50"
        @click="emit('changeStatus', comment.id, 'approved')"
      >
        <CheckCircle class="h-3.5 w-3.5" />
        <span>تایید</span>
      </button>

      <button
        v-if="comment.status !== 'pending'"
        type="button"
        :disabled="isUpdating"
        class="inline-flex items-center gap-1 rounded-lg border border-warning-border bg-warning-surface px-2.5 py-1 font-bold text-warning disabled:opacity-50"
        @click="emit('changeStatus', comment.id, 'pending')"
      >
        <Clock class="h-3.5 w-3.5" />
        <span>در انتظار</span>
      </button>

      <button
        v-if="comment.status !== 'spam'"
        type="button"
        :disabled="isUpdating"
        class="inline-flex items-center gap-1 rounded-lg border border-destructive-border bg-destructive-surface px-2.5 py-1 font-bold text-destructive disabled:opacity-50"
        @click="emit('changeStatus', comment.id, 'spam')"
      >
        <ShieldAlert class="h-3.5 w-3.5" />
        <span>اسپم</span>
      </button>
    </div>
  </div>
</template>
