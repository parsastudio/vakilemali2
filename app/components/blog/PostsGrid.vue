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
        <BlogPostCardSkeleton v-for="idx in 2" :key="idx" variant="featured" />
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <BlogPostCardSkeleton
          v-for="idx in Math.max(0, skeletonCount - 2)"
          :key="idx"
          variant="editorial"
        />
      </div>
    </div>

    <div v-else-if="variant === 'ranked'" class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <BlogPostCardSkeleton v-for="idx in skeletonCount" :key="idx" variant="ranked" />
    </div>

    <div v-else :class="editorialGridClass">
      <BlogPostCardSkeleton v-for="idx in skeletonCount" :key="idx" variant="editorial" />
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
