<script setup lang="ts">
import { ArrowLeft, CalendarDays } from 'lucide-vue-next';
import type { PostCardDto } from '~/domain/post';

const props = withDefaults(
  defineProps<{
    post: PostCardDto;
    variant?: 'editorial' | 'featured' | 'ranked' | 'compact';
    rank?: number;
  }>(),
  {
    variant: 'editorial',
    rank: undefined,
  },
);

const formattedDate = computed(() =>
  props.post.updatedAt ? formatJalaliDate(props.post.updatedAt, { format: 'long' }) : null,
);
</script>

<template>
  <NuxtLink
    v-if="variant === 'featured'"
    :to="`/${post.slug}`"
    class="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-primary/40"
  >
    <div class="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-surface-subtle">
      <UiAppImage
        :src="post.thumbnail"
        :alt="post.title"
        img-class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    </div>

    <div class="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
      <div class="space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span
            v-if="post.categoryName"
            class="text-xs font-bold text-accent-text"
          >
            {{ post.categoryName }}
          </span>
          <span
            v-if="formattedDate"
            class="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
          >
            <CalendarDays class="h-3.5 w-3.5" />
            <span>{{ formattedDate }}</span>
          </span>
        </div>

        <h3 class="text-base font-bold leading-8 text-primary transition-colors group-hover:text-accent-text sm:text-lg">
          {{ post.title }}
        </h3>

        <p
          v-if="post.excerpt"
          class="line-clamp-2 text-xs leading-6 text-muted-foreground sm:text-sm"
        >
          {{ post.excerpt }}
        </p>
      </div>

      <div class="flex items-center gap-1.5 pt-1 text-xs font-bold text-primary transition-colors group-hover:text-accent-text">
        <span>مطالعه مقاله</span>
        <ArrowLeft class="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
      </div>
    </div>
  </NuxtLink>

  <NuxtLink
    v-else-if="variant === 'ranked'"
    :to="`/${post.slug}`"
    class="group flex items-center gap-4 rounded-xl border border-border bg-surface-subtle/50 p-3.5 transition-colors hover:border-primary/40 hover:bg-surface"
  >
    <span
      v-if="rank !== undefined"
      class="w-7 shrink-0 text-center text-lg font-bold tabular-nums text-accent-text"
    >
      {{ toPersianDigits(String(rank).padStart(2, '0')) }}
    </span>

    <div class="relative aspect-[4/3] w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-subtle sm:w-24">
      <UiAppImage
        :src="post.thumbnail"
        :alt="post.title"
        img-class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
      />
    </div>

    <div class="min-w-0 flex-1 space-y-1">
      <span
        v-if="post.categoryName"
        class="block truncate text-[11px] font-bold text-accent-text"
      >
        {{ post.categoryName }}
      </span>
      <h3 class="line-clamp-2 text-sm font-bold leading-6 text-foreground transition-colors group-hover:text-primary">
        {{ post.title }}
      </h3>
    </div>
  </NuxtLink>

  <NuxtLink
    v-else
    :to="`/${post.slug}`"
    class="group flex flex-row items-start gap-3.5 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-primary/40 sm:flex-col sm:gap-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0"
  >
    <div
      class="relative shrink-0 overflow-hidden rounded-lg border border-border bg-surface-subtle transition-colors group-hover:border-primary/40 sm:w-full sm:rounded-xl"
      :class="variant === 'compact' ? 'aspect-[4/3] w-24 sm:aspect-[16/10]' : 'aspect-[4/3] w-28 sm:aspect-[16/10]'"
    >
      <UiAppImage
        :src="post.thumbnail"
        :alt="post.title"
        img-class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    </div>

    <div class="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:w-full">
      <div class="flex w-full flex-wrap items-center justify-between gap-2">
        <span
          v-if="post.categoryName"
          class="text-[11px] font-bold text-accent-text"
        >
          {{ post.categoryName }}
        </span>
        <span
          v-if="formattedDate && variant !== 'compact'"
          class="text-[11px] text-muted-foreground"
        >
          {{ formattedDate }}
        </span>
      </div>

      <h3
        class="font-bold leading-relaxed text-foreground transition-colors group-hover:text-primary"
        :class="
          variant === 'compact'
            ? 'line-clamp-3 text-sm sm:line-clamp-2 sm:text-[14px]'
            : 'line-clamp-3 text-sm sm:line-clamp-2 sm:text-[15px]'
        "
      >
        {{ post.title }}
      </h3>

      <p
        v-if="post.excerpt && variant === 'editorial'"
        class="hidden line-clamp-2 text-xs leading-6 text-muted-foreground sm:block"
      >
        {{ post.excerpt }}
      </p>
    </div>
  </NuxtLink>
</template>
