<script setup lang="ts">
import type { PostCardDto } from '~/domain/post';

const props = defineProps<{
  post: PostCardDto;
}>();
</script>

<template>
  <NuxtLink
    :to="`/${props.post.slug}`"
    class="group flex flex-col items-start gap-3"
  >
    <div class="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-surface-subtle transition-colors group-hover:border-primary/40">
      <UiAppImage
        :src="props.post.thumbnail"
        :alt="props.post.title"
        img-class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    </div>

    <div class="flex w-full flex-col items-start gap-1">
      <span
        v-if="props.post.categoryName"
        class="text-[11px] font-bold text-accent-text"
      >
        {{ props.post.categoryName }}
      </span>
      <h3 class="line-clamp-2 text-sm font-bold leading-relaxed text-foreground transition-colors group-hover:text-primary sm:text-[15px]">
        {{ props.post.title }}
      </h3>
    </div>
  </NuxtLink>
</template>
