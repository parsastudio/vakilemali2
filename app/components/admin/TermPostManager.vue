<script setup lang="ts">
import { FileText, Loader2, Plus, Search, Trash2 } from 'lucide-vue-next';
import { toPersianDigits } from '~/core/normalize';
import type { TermPostItemDto } from '~/domain/termAdmin';

const props = defineProps<{
  termId: number;
}>();

const toast = useAdminToast();
const connectedPosts = ref<TermPostItemDto[]>([]);
const isLoading = ref(false);
const searchText = ref('');
const searchResults = ref<TermPostItemDto[]>([]);
const isSearching = ref(false);
let timer: ReturnType<typeof setTimeout> | null = null;

async function fetchConnectedPosts(): Promise<void> {
  isLoading.value = true;
  try {
    const res = await $fetch<{ posts: TermPostItemDto[] }>(`/api/admin/terms/${props.termId}/posts`);
    connectedPosts.value = res.posts;
  } finally {
    isLoading.value = false;
  }
}

watch(
  () => props.termId,
  () => {
    searchText.value = '';
    searchResults.value = [];
    fetchConnectedPosts();
  },
  { immediate: true },
);

watch(searchText, (val) => {
  if (timer) clearTimeout(timer);
  if (val.trim().length < 2) {
    searchResults.value = [];
    return;
  }
  isSearching.value = true;
  timer = setTimeout(async () => {
    try {
      const res = await $fetch<{ posts: TermPostItemDto[] }>('/api/admin/terms/search-posts', {
        query: { termId: props.termId, q: val.trim() },
      });
      searchResults.value = res.posts;
    } finally {
      isSearching.value = false;
    }
  }, 350);
});

async function attachPost(post: TermPostItemDto): Promise<void> {
  try {
    await $fetch(`/api/admin/terms/${props.termId}/posts`, {
      method: 'POST',
      body: { postId: post.id },
    });
    connectedPosts.value = [post, ...connectedPosts.value];
    searchResults.value = [];
    searchText.value = '';
    toast.success('نوشته به این دسته‌بندی متصل شد.');
  } catch {
    toast.error('خطا در اتصال نوشته.');
  }
}

async function detachPost(postId: number): Promise<void> {
  try {
    await $fetch(`/api/admin/terms/${props.termId}/posts/${postId}`, {
      method: 'DELETE',
    });
    connectedPosts.value = connectedPosts.value.filter((p) => p.id !== postId);
    toast.success('اتصال نوشته حذف شد.');
  } catch {
    toast.error('خطا در حذف اتصال.');
  }
}
</script>

<template>
  <div class="space-y-4 border-t border-border pt-5">
    <h4 class="flex items-center gap-2 text-sm font-bold text-primary">
      <FileText class="h-4 w-4 text-accent" />
      <span>پست‌های متصل</span>
      <span class="rounded-md bg-accent/15 px-2 py-0.5 text-xs text-accent">
        {{ toPersianDigits(connectedPosts.length) }}
      </span>
    </h4>

    <div class="relative">
      <input
        v-model="searchText"
        type="text"
        placeholder="جستجو جهت اتصال نوشته..."
        class="h-10 w-full rounded-xl border border-input-border bg-surface-subtle pr-3 pl-9 text-xs text-foreground outline-none focus:border-primary"
      />
      <Loader2 v-if="isSearching" class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 animate-spin text-accent" />
      <Search v-else class="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

      <div
        v-if="searchResults.length > 0"
        class="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-elevated"
      >
        <button
          v-for="p in searchResults"
          :key="p.id"
          type="button"
          class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-right text-xs hover:bg-surface-subtle"
          @click="attachPost(p)"
        >
          <span class="truncate font-bold text-foreground">{{ p.title }}</span>
          <Plus class="h-4 w-4 shrink-0 text-success" />
        </button>
      </div>
    </div>

    <div v-if="isLoading" class="space-y-2">
      <div v-for="i in 3" :key="i" class="h-9 animate-pulse rounded-lg bg-muted" />
    </div>

    <div v-else-if="connectedPosts.length === 0" class="rounded-xl border border-dashed border-border py-4 text-center text-xs text-muted-foreground">
      بدون پست متصل
    </div>

    <div v-else class="max-h-52 space-y-2 overflow-y-auto">
      <div
        v-for="p in connectedPosts"
        :key="p.id"
        class="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-2 text-xs"
      >
        <span class="truncate font-medium text-foreground">{{ p.title }}</span>
        <button
          type="button"
          class="rounded-md p-1 text-muted-foreground hover:bg-destructive-surface hover:text-destructive"
          @click="detachPost(p.id)"
        >
          <Trash2 class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  </div>
</template>
