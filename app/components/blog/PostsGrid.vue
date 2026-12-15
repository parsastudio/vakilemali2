<script setup lang="ts">
import type { PostCardDto } from '~/domain/post';

const props = withDefaults(
  defineProps<{
    posts: readonly PostCardDto[];
    variant?: 'editorial' | 'featured-split' | 'ranked';
    isLoading?: boolean;
    error?: string | null;
    skeletonCount?: number;
    emptyTitle?: string;
    emptyDescription?: string;
  }>(),
  {
    variant: 'editorial',
    isLoading: false,
    error: null,
    skeletonCount: 6,
    emptyTitle: 'مقاله‌ای یافت نشد',
    emptyDescription: 'در این بخش هنوز مطلبی منتشر نشده است.',
  },
);

const emit = defineEmits<{
  retry: [];
}>();

const featuredPosts = computed(() => props.posts.slice(0, 2));
const secondaryPosts = computed(() => props.posts.slice(2));
const editorialGridClass = 'grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-9 lg:grid-cols-3';
</script>

<template>
  <template v-if="isLoading">
    <div v-if="variant === 'featured-split'" class="space-y-8">
      <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div
          v-for="idx in 2"
          :key="idx"
          class="flex animate-pulse flex-col overflow-hidden rounded-2xl border border-border bg-surface"
        >
          <div class="aspect-[16/10] w-full bg-muted" />
          <div class="space-y-3 p-5 sm:p-6">
            <div class="h-3 w-20 rounded bg-muted" />
            <div class="h-5 w-4/5 rounded bg-muted" />
            <div class="h-3.5 w-full rounded bg-muted" />
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div
          v-for="idx in Math.max(0, skeletonCount - 2)"
          :key="idx"
          class="flex animate-pulse flex-row gap-3.5 rounded-xl border border-border p-3 sm:flex-col sm:border-0 sm:p-0"
        >
          <div class="aspect-[4/3] w-24 shrink-0 rounded-lg bg-muted sm:aspect-[16/10] sm:w-full" />
          <div class="flex-1 space-y-2">
            <div class="h-3 w-16 rounded bg-muted" />
            <div class="h-4 w-full rounded bg-muted" />
            <div class="h-4 w-2/3 rounded bg-muted" />
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="variant === 'ranked'" class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div
        v-for="idx in skeletonCount"
        :key="idx"
        class="flex animate-pulse items-center gap-4 rounded-xl border border-border p-3.5"
      >
        <div class="h-5 w-7 rounded bg-muted" />
        <div class="aspect-[4/3] w-20 shrink-0 rounded-lg bg-muted sm:w-24" />
        <div class="flex-1 space-y-2">
          <div class="h-3 w-16 rounded bg-muted" />
          <div class="h-4 w-4/5 rounded bg-muted" />
        </div>
      </div>
    </div>

    <div v-else :class="editorialGridClass">
      <div
        v-for="idx in skeletonCount"
        :key="idx"
        class="flex animate-pulse flex-row gap-3.5 rounded-xl border border-border p-3 sm:flex-col sm:border-0 sm:p-0"
      >
        <div class="aspect-[4/3] w-28 shrink-0 rounded-lg bg-muted sm:aspect-[16/10] sm:w-full sm:rounded-xl" />
        <div class="flex-1 space-y-2.5 sm:w-full">
          <div class="h-3 w-20 rounded bg-muted" />
          <div class="h-4 w-full rounded bg-muted" />
          <div class="h-4 w-3/4 rounded bg-muted" />
        </div>
      </div>
    </div>
  </template>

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

  <div v-else-if="variant === 'featured-split'" class="space-y-8">
    <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
      <BlogPostCard
        v-for="post in featuredPosts"
        :key="post.id"
        :post="post"
        variant="featured"
      />
    </div>

    <div
      v-if="secondaryPosts.length > 0"
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4"
    >
      <BlogPostCard
        v-for="post in secondaryPosts"
        :key="post.id"
        :post="post"
        variant="compact"
      />
    </div>
  </div>

  <div v-else-if="variant === 'ranked'" class="grid grid-cols-1 gap-4 md:grid-cols-2">
    <BlogPostCard
      v-for="(post, idx) in posts"
      :key="post.id"
      :post="post"
      variant="ranked"
      :rank="idx + 1"
    />
  </div>

  <div v-else :class="editorialGridClass">
    <BlogPostCard
      v-for="post in posts"
      :key="post.id"
      :post="post"
      variant="editorial"
    />
  </div>
</template>
