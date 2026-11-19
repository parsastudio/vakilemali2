<script setup lang="ts">
import { ImageOff } from 'lucide-vue-next';
import type { PostCardDto } from '~/domain/post';

const props = defineProps<{
  post: PostCardDto;
}>();

const imageFailed = ref(false);
</script>

<template>
  <NuxtLink
    :to="`/${props.post.slug}`"
    class="group flex flex-col items-start gap-3 rounded-2xl border border-border bg-surface p-3 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-accent/50 hover:shadow-elevated"
  >
    <div class="relative aspect-square w-full overflow-hidden rounded-xl bg-surface-subtle">
      <NuxtImg
        v-if="props.post.thumbnail && !imageFailed"
        :src="props.post.thumbnail"
        :alt="props.post.title"
        loading="lazy"
        sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 200px"
        class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        @error="imageFailed = true"
      />
      <div
        v-else
        class="flex h-full w-full items-center justify-center text-muted-foreground"
      >
        <ImageOff class="h-8 w-8 opacity-40" />
      </div>
    </div>

    <div class="flex w-full flex-col items-start gap-1.5">
      <span
        v-if="props.post.categoryName"
        class="inline-block rounded-full bg-primary/5 px-2.5 py-0.5 text-[11px] font-bold text-primary"
      >
        {{ props.post.categoryName }}
      </span>
      <h3 class="line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-base">
        {{ props.post.title }}
      </h3>
    </div>
  </NuxtLink>
</template>
