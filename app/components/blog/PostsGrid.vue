<script setup lang="ts">
import type { PostCardDto } from '~/domain/post';

withDefaults(
  defineProps<{
    posts: readonly PostCardDto[];
    isLoading?: boolean;
    error?: string | null;
    skeletonCount?: number;
    emptyTitle?: string;
    emptyDescription?: string;
  }>(),
  {
    isLoading: false,
    error: null,
    skeletonCount: 8,
    emptyTitle: 'مقاله‌ای یافت نشد',
    emptyDescription: 'در این بخش هنوز مطلبی منتشر نشده است.',
  },
);

const emit = defineEmits<{
  retry: [];
}>();
</script>

<template>
  <div v-if="isLoading" class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
    <div
      v-for="idx in skeletonCount"
      :key="idx"
      class="flex animate-pulse flex-col gap-3 rounded-2xl border border-border bg-surface p-3"
    >
      <div class="aspect-square w-full rounded-xl bg-muted" />
      <div class="h-4 w-16 rounded-full bg-muted" />
      <div class="h-4 w-full rounded bg-muted" />
      <div class="h-4 w-2/3 rounded bg-muted" />
    </div>
  </div>

  <UiAppErrorState
    v-else-if="error"
    :message="error"
    @retry="emit('retry')"
  />

  <UiAppEmptyState
    v-else-if="posts.length === 0"
    :title="emptyTitle"
    :description="emptyDescription"
  >
    <template v-if="$slots.emptyAction" #action>
      <slot name="emptyAction" />
    </template>
  </UiAppEmptyState>

  <div v-else class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
    <BlogPostCard
      v-for="post in posts"
      :key="post.id"
      :post="post"
    />
  </div>
</template>
