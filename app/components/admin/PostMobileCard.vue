<script setup lang="ts">
import { Edit, Eye, Trash2, Zap } from 'lucide-vue-next';
import { buildPostPreviewPath, POST_STATUS_META } from '~/core/adminMeta';
import type { AdminPostListItemDto } from '~/domain/postAdmin';

defineProps<{
  post: AdminPostListItemDto;
  selected: boolean;
}>();

const emit = defineEmits<{
  toggleSelect: [id: number, shiftKey: boolean];
  quickEdit: [id: number];
  delete: [id: number];
}>();
</script>

<template>
  <div
    class="overflow-hidden rounded-2xl border bg-surface shadow-card"
    :class="selected ? 'border-primary' : 'border-border'"
  >
    <div class="flex items-start gap-3 p-4">
      <AdminSelectionCheckbox
        :checked="selected"
        :label="`انتخاب نوشته ${post.title}`"
        input-class="mt-1 h-5 w-5 cursor-pointer accent-primary"
        @toggle="emit('toggleSelect', post.id, $event)"
      />
      <div class="min-w-0 flex-1">
        <NuxtLink :to="`/admin/posts/${post.id}`" class="block font-bold text-foreground hover:text-primary">
          {{ post.title }}
        </NuxtLink>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <span class="rounded-md border px-2 py-0.5 text-[11px] font-bold" :class="POST_STATUS_META[post.status].classes">
            {{ POST_STATUS_META[post.status].label }}
          </span>
          <span class="text-xs text-muted-foreground">
            {{ formatJalaliDate(post.createdAt, { format: 'numeric' }) }}
          </span>
          <span class="text-xs font-bold text-primary tabular-nums">
            {{ formatPersianNumber(post.viewCount) }} بازدید
          </span>
          <span
            v-if="post.hasRedirect"
            class="rounded border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary"
          >
            ریدارکت ۳۰۱
          </span>
          <span
            v-if="post.hasCustomCta || (post.ctaMode && post.ctaMode !== 'auto')"
            class="rounded border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[10px] font-bold text-accent-text"
          >
            CTA سفارشی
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
      <NuxtLink
        :to="buildPostPreviewPath(post.slug, post.status)"
        target="_blank"
        class="flex flex-col items-center gap-1 py-2.5 text-success"
      >
        <Eye class="h-4 w-4" />
        <span>{{ post.status === 'published' ? 'نمایش' : 'پیش‌نمایش' }}</span>
      </NuxtLink>
      <button type="button" class="flex flex-col items-center gap-1 py-2.5 text-destructive" @click="emit('delete', post.id)">
        <Trash2 class="h-4 w-4" />
        <span>حذف</span>
      </button>
    </div>
  </div>
</template>
