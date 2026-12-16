<script setup lang="ts">
import {
  CheckCircle,
  Clock,
  CornerDownLeft,
  Loader2,
  MoreHorizontal,
  Pencil,
  Reply,
  ShieldAlert,
  Trash2,
} from 'lucide-vue-next';
import { COMMENT_STATUS_META } from '~/core/adminMeta';
import type { AdminCommentItemDto, AdminCommentTreeNode, CommentStatus } from '~/domain/commentAdmin';

const props = withDefaults(
  defineProps<{
    comment: AdminCommentTreeNode;
    level?: number;
    isSelectedFn: (id: number) => boolean;
    updatingCommentId?: number | null;
  }>(),
  {
    level: 0,
    updatingCommentId: null,
  },
);

const emit = defineEmits<{
  toggleSelect: [id: number, shiftKey: boolean];
  edit: [comment: AdminCommentItemDto];
  reply: [comment: AdminCommentItemDto];
  delete: [id: number];
  changeStatus: [id: number, status: CommentStatus];
}>();

const selected = computed(() => props.isSelectedFn(props.comment.id));
const statusMeta = computed(() => COMMENT_STATUS_META[props.comment.status]);
const isUpdating = computed(() => props.updatingCommentId === props.comment.id);
const isTextExpanded = ref(false);
const showMoreActions = ref(false);
const isLongComment = computed(() => props.comment.content.length > 170);

function handleCheckboxClick(e: MouseEvent): void {
  if (e.shiftKey && typeof window !== 'undefined') {
    window.getSelection()?.removeAllRanges();
  }
  const target = e.currentTarget as HTMLInputElement;
  emit('toggleSelect', props.comment.id, e.shiftKey);
  void nextTick(() => {
    target.checked = selected.value;
  });
}
</script>

<template>
  <tr
    class="group border-b border-border transition-colors"
    :class="selected ? 'bg-primary/5' : 'hover:bg-surface-subtle/60'"
  >
    <td class="w-12 select-none p-4 text-center align-top">
      <input
        type="checkbox"
        :checked="selected"
        :aria-label="`انتخاب دیدگاه ${comment.authorName}`"
        class="h-4 w-4 cursor-pointer accent-primary"
        @click="handleCheckboxClick"
      >
    </td>

    <td class="w-52 p-4 align-top">
      <div class="flex items-start gap-2.5" :style="{ paddingRight: `${level * 20}px` }">
        <CornerDownLeft v-if="level > 0" class="mt-2 h-4 w-4 shrink-0 text-muted-foreground" />
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
          {{ comment.authorName.slice(0, 1) }}
        </div>
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-foreground">{{ comment.authorName }}</p>
          <p v-if="comment.authorEmail" dir="ltr" class="truncate text-right text-xs text-muted-foreground">
            {{ comment.authorEmail }}
          </p>
          <p class="mt-0.5 text-[11px] text-muted-foreground">
            {{ formatJalaliDate(comment.createdAt, { format: 'numeric' }) }}
          </p>
        </div>
      </div>
    </td>

    <td class="max-w-md p-4 align-top">
      <div
        v-if="level === 0 && comment.parentId !== null && comment.parentContentSnippet"
        class="mb-2 rounded-lg border-r-2 border-r-accent bg-surface-subtle px-2.5 py-1.5 text-[11px] text-muted-foreground"
      >
        <span class="font-bold text-primary">در پاسخ به {{ comment.parentAuthorName || 'دیدگاه قبلی' }}:</span>
        <span> «{{ comment.parentContentSnippet }}»</span>
      </div>

      <p
        class="text-sm leading-relaxed text-foreground/90"
        :class="isTextExpanded ? 'whitespace-pre-line' : 'line-clamp-3'"
      >
        {{ comment.content }}
      </p>

      <button
        v-if="isLongComment"
        type="button"
        class="mt-1 text-[11px] font-bold text-accent-text hover:underline"
        @click="isTextExpanded = !isTextExpanded"
      >
        {{ isTextExpanded ? 'بستن متن' : 'مشاهده کامل' }}
      </button>
    </td>

    <td class="w-44 p-4 align-top">
      <NuxtLink
        :to="`/${comment.postSlug}`"
        target="_blank"
        class="line-clamp-2 text-xs font-bold text-primary-light hover:underline"
      >
        {{ comment.postTitle }}
      </NuxtLink>
    </td>

    <td class="w-32 p-4 align-top">
      <span
        class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold"
        :class="statusMeta.classes"
      >
        <Loader2 v-if="isUpdating" class="h-3 w-3 animate-spin" />
        <CheckCircle v-else-if="comment.status === 'approved'" class="h-3 w-3" />
        <ShieldAlert v-else-if="comment.status === 'spam'" class="h-3 w-3" />
        <Clock v-else class="h-3 w-3" />
        <span>{{ statusMeta.label }}</span>
      </span>
    </td>

    <td class="w-56 p-4 align-top">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          v-if="comment.status !== 'approved'"
          type="button"
          :disabled="isUpdating"
          title="تایید دیدگاه"
          class="inline-flex items-center gap-1 rounded-lg border border-success-border bg-success-surface px-2.5 py-1.5 text-xs font-bold text-success transition-colors hover:bg-success hover:text-primary-foreground disabled:opacity-50"
          @click="emit('changeStatus', comment.id, 'approved')"
        >
          <CheckCircle class="h-3.5 w-3.5" />
          <span>تایید</span>
        </button>

        <button
          type="button"
          title="پاسخ"
          class="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-bold text-primary transition-colors hover:border-primary"
          @click="emit('reply', comment)"
        >
          <Reply class="h-3.5 w-3.5" />
          <span>پاسخ</span>
        </button>

        <button
          v-if="comment.status !== 'spam'"
          type="button"
          :disabled="isUpdating"
          title="اسپم"
          class="inline-flex items-center gap-1 rounded-lg border border-destructive-border bg-destructive-surface px-2 py-1.5 text-xs font-bold text-destructive transition-colors hover:bg-destructive hover:text-primary-foreground disabled:opacity-50"
          @click="emit('changeStatus', comment.id, 'spam')"
        >
          <ShieldAlert class="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          title="عملیات بیشتر"
          :aria-expanded="showMoreActions"
          class="rounded-lg border border-border bg-surface-subtle p-1.5 text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          @click="showMoreActions = !showMoreActions"
        >
          <MoreHorizontal class="h-4 w-4" />
        </button>
      </div>

      <div
        v-if="showMoreActions"
        class="mt-2 flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-2"
      >
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-md border border-warning-border bg-warning-surface px-2 py-1 text-[11px] font-bold text-warning"
          @click="emit('edit', comment)"
        >
          <Pencil class="h-3 w-3" />
          <span>ویرایش</span>
        </button>

        <button
          v-if="comment.status !== 'pending'"
          type="button"
          :disabled="isUpdating"
          class="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2 py-1 text-[11px] font-bold text-foreground disabled:opacity-50"
          @click="emit('changeStatus', comment.id, 'pending')"
        >
          <Clock class="h-3 w-3" />
          <span>در انتظار</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-md border border-destructive-border bg-destructive-surface px-2 py-1 text-[11px] font-bold text-destructive"
          @click="emit('delete', comment.id)"
        >
          <Trash2 class="h-3 w-3" />
          <span>حذف</span>
        </button>
      </div>
    </td>
  </tr>

  <AdminCommentDesktopRow
    v-for="child in comment.children"
    :key="child.id"
    :comment="child"
    :level="level + 1"
    :is-selected-fn="isSelectedFn"
    :updating-comment-id="updatingCommentId"
    @toggle-select="(id, shift) => emit('toggleSelect', id, shift)"
    @edit="emit('edit', $event)"
    @reply="emit('reply', $event)"
    @delete="emit('delete', $event)"
    @change-status="(id, status) => emit('changeStatus', id, status)"
  />
</template>
