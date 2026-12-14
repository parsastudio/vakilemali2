<script setup lang="ts">
import { Pencil, Reply, Trash2 } from 'lucide-vue-next';
import { COMMENT_STATUS_META } from '~/core/adminMeta';
import type { AdminCommentItemDto } from '~/domain/commentAdmin';

defineProps<{
  comment: AdminCommentItemDto;
  selected: boolean;
}>();

const emit = defineEmits<{
  toggleSelect: [id: number];
  reply: [comment: AdminCommentItemDto];
  edit: [comment: AdminCommentItemDto];
  delete: [id: number];
}>();
</script>

<template>
  <div class="space-y-3 p-4" :class="selected ? 'bg-primary/5' : ''">
    <div class="flex items-start justify-between gap-2">
      <div class="flex items-center gap-2.5">
        <input
          type="checkbox"
          :checked="selected"
          class="h-4 w-4 accent-primary"
          @change="emit('toggleSelect', comment.id)"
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

    <p class="text-sm leading-relaxed text-foreground/90">{{ comment.content }}</p>

    <div class="flex items-center justify-between text-xs">
      <NuxtLink :to="`/${comment.postSlug}`" class="max-w-[60%] truncate font-bold text-primary-light">
        {{ comment.postTitle }}
      </NuxtLink>
      <span class="rounded-md bg-surface-subtle px-2 py-0.5 font-bold text-muted-foreground">
        {{ COMMENT_STATUS_META[comment.status].label }}
      </span>
    </div>
  </div>
</template>
