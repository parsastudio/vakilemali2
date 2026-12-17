<script setup lang="ts">
import { Loader2, Plus, Search, Trash2 } from 'lucide-vue-next';
import type { SimplePostItemDto } from '~/domain/common';

defineProps<{
  connectedPosts: readonly SimplePostItemDto[];
  isLoading: boolean;
  errorMessage?: string | null;
  searchText: string;
  searchResults: readonly SimplePostItemDto[];
  isSearching: boolean;
}>();

const emit = defineEmits<{
  'update:searchText': [value: string];
  attach: [post: SimplePostItemDto];
  detach: [postId: number];
  retry: [];
}>();
</script>

<template>
  <div class="space-y-4">
    <div class="relative">
      <input
        :value="searchText"
        type="text"
        placeholder="جستجو جهت اتصال نوشته جدید..."
        class="h-10 w-full rounded-xl border border-input-border bg-surface-subtle pr-3 pl-9 text-xs text-foreground outline-none focus:border-primary"
        @input="emit('update:searchText', ($event.target as HTMLInputElement).value)"
      >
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
          @click="emit('attach', p)"
        >
          <span class="truncate font-bold text-foreground">{{ p.title }}</span>
          <Plus class="h-4 w-4 shrink-0 text-success" />
        </button>
      </div>
    </div>

    <div v-if="isLoading" class="space-y-2">
      <div v-for="i in 3" :key="i" class="h-9 animate-pulse rounded-lg bg-muted" />
    </div>

    <UiAppErrorState
      v-else-if="errorMessage"
      :message="errorMessage"
      @retry="emit('retry')"
    />

    <div v-else-if="connectedPosts.length === 0" class="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
      هنوز نوشته‌ای به این دسته‌بندی متصل نشده است.
    </div>

    <div v-else class="max-h-72 space-y-2 overflow-y-auto">
      <div
        v-for="p in connectedPosts"
        :key="p.id"
        class="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-2 text-xs"
      >
        <NuxtLink
          :to="`/admin/posts/${p.id}`"
          class="min-w-0 flex-1 truncate font-medium text-foreground hover:text-primary"
        >
          {{ p.title }}
        </NuxtLink>
        <button
          type="button"
          title="قطع اتصال از این دسته"
          class="rounded-md p-1 text-muted-foreground hover:bg-destructive-surface hover:text-destructive"
          @click="emit('detach', p.id)"
        >
          <Trash2 class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  </div>
</template>
