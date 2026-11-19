<script setup lang="ts">
import { Edit, Eye, Trash2, Zap } from 'lucide-vue-next';
import type { AdminPostListItemDto, AdminPostStatus } from '~/domain/postAdmin';

defineProps<{
  post: AdminPostListItemDto;
  selected: boolean;
}>();

const emit = defineEmits<{
  toggleSelect: [id: number];
  quickEdit: [id: number];
  delete: [id: number];
}>();

function statusBadgeLabel(st: AdminPostStatus): string {
  if (st === 'published') return 'منتشر شده';
  if (st === 'archived') return 'بایگانی';
  return 'پیش‌نویس';
}

function statusBadgeClass(st: AdminPostStatus): string {
  if (st === 'published') return 'bg-success-surface text-success border-success-border';
  if (st === 'archived') return 'bg-surface-subtle text-muted-foreground border-border';
  return 'bg-warning-surface text-warning border-warning-border';
}
</script>

<template>
  <div
    class="overflow-hidden rounded-2xl border bg-surface shadow-card"
    :class="selected ? 'border-primary' : 'border-border'"
  >
    <div class="flex items-start gap-3 p-4">
      <input
        type="checkbox"
        :checked="selected"
        class="mt-1 h-5 w-5 accent-primary"
        @change="emit('toggleSelect', post.id)"
      />
      <div class="min-w-0 flex-1">
        <NuxtLink :to="`/admin/posts/${post.id}`" class="block font-bold text-foreground hover:text-primary">
          {{ post.title }}
        </NuxtLink>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <span class="rounded-md border px-2 py-0.5 text-[11px] font-bold" :class="statusBadgeClass(post.status)">
            {{ statusBadgeLabel(post.status) }}
          </span>
          <span class="text-xs text-muted-foreground">
            {{ formatJalaliDate(post.createdAt, { format: 'numeric' }) }}
          </span>
          <span class="text-xs font-bold text-primary">
            {{ toPersianDigits(post.viewCount) }} بازدید
          </span>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-4 divide-x divide-x-reverse border-t border-border text-xs font-bold">
      <button type="button" class="flex flex-col items-center gap-1 py-2.5 text-warning" @click="emit('quickEdit', post.id)">
        <Zap class="h-4 w-4" />
        <span>سریع</span>
      </button>
      <NuxtLink :to="`/admin/posts/${post.id}`" class="flex flex-col items-center gap-1 py-2.5 text-primary">
        <Edit class="h-4 w-4" />
        <span>ویرایش</span>
      </NuxtLink>
      <NuxtLink :to="`/${post.slug}`" target="_blank" class="flex flex-col items-center gap-1 py-2.5 text-success">
        <Eye class="h-4 w-4" />
        <span>نمایش</span>
      </NuxtLink>
      <button type="button" class="flex flex-col items-center gap-1 py-2.5 text-destructive" @click="emit('delete', post.id)">
        <Trash2 class="h-4 w-4" />
        <span>حذف</span>
      </button>
    </div>
  </div>
</template>
