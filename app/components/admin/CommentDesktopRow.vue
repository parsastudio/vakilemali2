<script setup lang="ts">
import { CheckCircle, Clock, CornerDownLeft, Pencil, Reply, ShieldAlert, Trash2 } from 'lucide-vue-next';
import { formatJalaliDate } from '~/core/date';
import type { AdminCommentItemDto, AdminCommentTreeNode, CommentStatus } from '~/domain/commentAdmin';

const props = withDefaults(
  defineProps<{
    comment: AdminCommentTreeNode;
    level?: number;
    isSelectedFn: (id: number) => boolean;
  }>(),
  {
    level: 0,
  },
);

const emit = defineEmits<{
  toggleSelect: [id: number, shiftKey: boolean];
  edit: [comment: AdminCommentItemDto];
  reply: [comment: AdminCommentItemDto];
  delete: [id: number];
}>();

const selected = computed(() => props.isSelectedFn(props.comment.id));

function badgeMeta(status: CommentStatus): { label: string; classes: string } {
  if (status === 'approved') {
    return {
      label: 'تایید شده',
      classes: 'bg-success-surface text-success border-success-border',
    };
  }
  if (status === 'spam') {
    return {
      label: 'اسپم',
      classes: 'bg-destructive-surface text-destructive border-destructive-border',
    };
  }
  return {
    label: 'در انتظار',
    classes: 'bg-warning-surface text-warning border-warning-border',
  };
}

function handleCheckboxClick(e: MouseEvent): void {
  emit('toggleSelect', props.comment.id, e.shiftKey);
}
</script>

<template>
  <tr
    class="group border-b border-border transition-colors"
    :class="selected ? 'bg-primary/5' : 'hover:bg-surface-subtle/60'"
  >
    <td class="w-14 p-4 text-center align-top">
      <input
        type="checkbox"
        :checked="selected"
        class="h-4 w-4 cursor-pointer accent-primary"
        @click.prevent="handleCheckboxClick"
      />
    </td>

    <td class="w-56 p-4 align-top">
      <div class="flex items-start gap-2.5" :style="{ paddingRight: `${level * 24}px` }">
        <CornerDownLeft v-if="level > 0" class="mt-2 h-4 w-4 shrink-0 text-muted-foreground" />
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
          {{ comment.authorName.slice(0, 1) }}
        </div>
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-foreground">{{ comment.authorName }}</p>
          <p dir="ltr" class="truncate text-right font-mono text-xs text-muted-foreground">
            {{ comment.authorEmail || '-' }}
          </p>
        </div>
      </div>
    </td>

    <td class="max-w-md p-4 align-top">
      <p class="line-clamp-3 text-sm leading-relaxed text-foreground/90">{{ comment.content }}</p>
    </td>

    <td class="w-48 p-4 align-top">
      <NuxtLink
        :to="`/${comment.postSlug}`"
        target="_blank"
        class="line-clamp-2 text-xs font-bold text-primary-light hover:underline"
      >
        {{ comment.postTitle }}
      </NuxtLink>
    </td>

    <td class="w-36 p-4 align-top">
      <div class="flex flex-col items-start gap-1.5">
        <span
          class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold"
          :class="badgeMeta(comment.status).classes"
        >
          <CheckCircle v-if="comment.status === 'approved'" class="h-3 w-3" />
          <ShieldAlert v-else-if="comment.status === 'spam'" class="h-3 w-3" />
          <Clock v-else class="h-3 w-3" />
          <span>{{ badgeMeta(comment.status).label }}</span>
        </span>
        <span class="text-[11px] text-muted-foreground">
          {{ formatJalaliDate(comment.createdAt, { format: 'numeric' }) }}
        </span>
      </div>
    </td>

    <td class="w-32 p-4 align-top">
      <div class="flex items-center gap-1 opacity-75 transition-opacity group-hover:opacity-100">
        <button
          type="button"
          title="پاسخ"
          class="rounded-lg p-2 text-muted-foreground hover:bg-primary/10 hover:text-primary"
          @click="emit('reply', comment)"
        >
          <Reply class="h-4 w-4" />
        </button>
        <button
          type="button"
          title="ویرایش"
          class="rounded-lg p-2 text-muted-foreground hover:bg-warning-surface hover:text-warning"
          @click="emit('edit', comment)"
        >
          <Pencil class="h-4 w-4" />
        </button>
        <button
          type="button"
          title="حذف"
          class="rounded-lg p-2 text-muted-foreground hover:bg-destructive-surface hover:text-destructive"
          @click="emit('delete', comment.id)"
        >
          <Trash2 class="h-4 w-4" />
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
    @toggle-select="(id, shift) => emit('toggleSelect', id, shift)"
    @edit="emit('edit', $event)"
    @reply="emit('reply', $event)"
    @delete="emit('delete', $event)"
  />
</template>
