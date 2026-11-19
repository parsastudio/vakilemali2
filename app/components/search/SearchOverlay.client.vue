<script setup lang="ts">
import {
  ArrowLeft,
  CornerDownLeft,
  Frown,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-vue-next';
import type { PostSearchResultDto } from '~/domain/post';

const props = defineProps<{
  isOpen: boolean;
  query: string;
  results: readonly PostSearchResultDto[];
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  hasMore: boolean;
}>();

const emit = defineEmits<{
  close: [];
  'update:query': [value: string];
  loadMore: [];
  retry: [];
}>();

const inputRef = ref<HTMLInputElement | null>(null);
const sentinelRef = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;

function handleKeyDown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && props.isOpen) {
    e.preventDefault();
    emit('close');
  }
}

function setupObserver(): void {
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  if (!sentinelRef.value || !props.hasMore) return;

  observer = new IntersectionObserver((entries) => {
    if (entries[0]?.isIntersecting && props.hasMore && !props.isLoadingMore) {
      emit('loadMore');
    }
  });
  observer.observe(sentinelRef.value);
}

watch(
  () => props.isOpen,
  async (open) => {
    if (open) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.paddingRight = `${scrollbarWidth}px`;
      document.body.style.overflow = 'hidden';
      await nextTick();
      inputRef.value?.focus();
    } else {
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    }
  },
);

watch([() => props.results.length, () => props.hasMore], async () => {
  await nextTick();
  setupObserver();
});

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyDown);
  if (observer) observer.disconnect();
  document.body.style.overflow = '';
  document.body.style.paddingRight = '';
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      role="dialog"
      aria-modal="true"
      aria-label="جستجو در مقالات"
      class="fixed inset-0 z-50 flex items-start justify-center bg-shell-dark/65 px-4 pt-[8vh] backdrop-blur-sm"
      @click="emit('close')"
    >
      <div
        class="flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated"
        @click.stop
      >
        <div class="border-b border-border bg-surface-subtle/60 p-4">
          <div class="flex items-center gap-3 rounded-xl border border-input-border bg-input-bg px-4 py-3 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
            <Search class="h-5 w-5 shrink-0 text-muted-foreground" />
            <input
              ref="inputRef"
              type="text"
              :value="query"
              autocomplete="off"
              placeholder="جستجو در مقالات (مثلا: چک، طلاق، قرارداد...)"
              class="h-6 flex-1 border-none bg-transparent p-0 text-sm text-foreground outline-none placeholder:text-input-placeholder sm:text-base"
              @input="emit('update:query', ($event.target as HTMLInputElement).value)"
            />

            <Loader2 v-if="isLoading" class="h-5 w-5 shrink-0 animate-spin text-accent" />
            <button
              v-else-if="query"
              type="button"
              aria-label="پاک کردن متن جستجو"
              class="rounded-full p-1 text-muted-foreground hover:bg-surface-subtle"
              @click="emit('update:query', '')"
            >
              <X class="h-4 w-4" />
            </button>
            <button
              v-else
              type="button"
              class="rounded-md bg-surface-subtle px-2 py-1 text-[10px] font-bold text-muted-foreground hover:text-destructive"
              @click="emit('close')"
            >
              ESC
            </button>
          </div>
        </div>

        <div class="min-h-[260px] flex-1 overflow-y-auto bg-background p-3">
          <div
            v-if="query.trim().length < 2"
            class="flex flex-col items-center justify-center py-12 text-center opacity-70"
          >
            <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface shadow-card">
              <Sparkles class="h-6 w-6 text-accent" />
            </div>
            <p class="text-sm font-bold text-foreground">جستجوی پیشرفته</p>
            <p class="mt-1 text-xs text-muted-foreground">
              عنوان مقاله یا کلمه کلیدی خود را وارد کنید (حداقل ۲ کاراکتر).
            </p>
          </div>

          <div v-else-if="isLoading" class="space-y-2">
            <div
              v-for="idx in 3"
              :key="idx"
              class="flex animate-pulse gap-4 rounded-xl bg-surface p-3"
            >
              <div class="h-15 w-15 shrink-0 rounded-lg bg-muted" />
              <div class="flex-1 space-y-2 py-1">
                <div class="h-3.5 w-2/3 rounded bg-muted" />
                <div class="h-2.5 w-full rounded bg-muted" />
              </div>
            </div>
          </div>

          <UiAppErrorState
            v-else-if="error"
            :message="error"
            @retry="emit('retry')"
          />

          <div v-else-if="results.length > 0" class="space-y-2">
            <NuxtLink
              v-for="post in results"
              :key="post.id"
              :to="`/${post.slug}`"
              class="group flex items-center gap-4 rounded-xl border border-transparent bg-surface p-3 transition-all hover:border-accent/40 hover:shadow-card"
              @click="emit('close')"
            >
              <div class="relative h-15 w-15 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-subtle">
                <img
                  v-if="post.thumbnail"
                  :src="post.thumbnail"
                  :alt="post.title"
                  class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div v-else class="flex h-full w-full items-center justify-center text-muted-foreground">
                  <Search class="h-5 w-5 opacity-40" />
                </div>
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex items-start justify-between gap-2">
                  <h3 class="line-clamp-1 text-sm font-bold text-foreground transition-colors group-hover:text-accent">
                    {{ post.title }}
                  </h3>
                  <CornerDownLeft class="h-4 w-4 shrink-0 text-muted-foreground/40 opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <p v-if="post.excerpt" class="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {{ post.excerpt }}
                </p>
              </div>
            </NuxtLink>

            <div v-if="hasMore" ref="sentinelRef" class="flex justify-center py-4">
              <Loader2 v-if="isLoadingMore" class="h-5 w-5 animate-spin text-accent" />
            </div>
          </div>

          <div v-else class="flex flex-col items-center justify-center py-12 text-center">
            <div class="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-destructive-surface text-destructive">
              <Frown class="h-7 w-7" />
            </div>
            <h3 class="text-sm font-bold text-foreground">نتیجه‌ای یافت نشد</h3>
            <p class="mt-1 text-xs text-muted-foreground">
              مقاله‌ای برای عبارت «{{ query }}» پیدا نشد.
            </p>
          </div>
        </div>

        <div class="flex items-center justify-between border-t border-border bg-surface-subtle/60 px-4 py-2.5 text-[11px] text-muted-foreground">
          <span>برای مطالعه مقاله کلیک کنید</span>
          <span class="inline-flex items-center gap-1">
            <span>مشاهده</span>
            <ArrowLeft class="h-3 w-3" />
          </span>
        </div>
      </div>
    </div>
  </Teleport>
</template>
