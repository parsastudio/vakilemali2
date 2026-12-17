<script setup lang="ts">
import { Search, X } from 'lucide-vue-next';
import type { TermPublicDto } from '~/domain/term';

const props = withDefaults(
  defineProps<{
    categories: readonly TermPublicDto[];
    selectedIds: readonly number[];
    layout?: 'list' | 'wrap';
    showSelectedChips?: boolean;
    searchPlaceholder?: string;
  }>(),
  {
    layout: 'list',
    showSelectedChips: false,
    searchPlaceholder: 'جستجو در دسته‌بندی‌ها...',
  },
);

const emit = defineEmits<{
  toggle: [id: number];
}>();

const categorySearch = ref('');

const selectedTerms = computed(() =>
  props.categories.filter((c) => props.selectedIds.includes(c.id)),
);

const filteredCategories = computed(() => {
  const q = categorySearch.value.trim().toLowerCase();
  if (!q) return props.categories;
  return props.categories.filter((c) => c.name.toLowerCase().includes(q));
});
</script>

<template>
  <div class="space-y-2.5">
    <div v-if="showSelectedChips && selectedTerms.length > 0" class="flex flex-wrap gap-1.5">
      <button
        v-for="term in selectedTerms"
        :key="term.id"
        type="button"
        class="inline-flex items-center gap-1 rounded-lg border border-primary/25 bg-primary/10 px-2 py-1 text-[11px] font-bold text-primary hover:bg-destructive-surface hover:text-destructive"
        @click="emit('toggle', term.id)"
      >
        <span>{{ term.name }}</span>
        <X class="h-3 w-3" />
      </button>
    </div>

    <div class="relative">
      <Search class="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        v-model="categorySearch"
        type="text"
        :placeholder="searchPlaceholder"
        class="w-full rounded-xl border border-input-border bg-surface-subtle py-2 pr-3 pl-9 text-xs text-foreground outline-none focus:border-primary"
      >
    </div>

    <div
      v-if="layout === 'wrap'"
      class="flex max-h-36 flex-wrap gap-2 overflow-y-auto rounded-xl border border-border bg-surface p-3"
    >
      <label
        v-for="cat in filteredCategories"
        :key="cat.id"
        class="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
        :class="
          selectedIds.includes(cat.id)
            ? 'border-primary bg-primary/10 font-bold text-primary'
            : 'border-border bg-surface-subtle text-foreground'
        "
      >
        <input
          type="checkbox"
          :checked="selectedIds.includes(cat.id)"
          class="h-4 w-4 accent-primary"
          @change="emit('toggle', cat.id)"
        >
        <span>{{ cat.name }}</span>
      </label>
    </div>

    <div v-else class="max-h-52 space-y-1 overflow-y-auto">
      <label
        v-for="cat in filteredCategories"
        :key="cat.id"
        class="flex cursor-pointer items-center gap-2.5 rounded-lg p-2 text-xs transition-colors hover:bg-surface-subtle"
      >
        <input
          type="checkbox"
          :checked="selectedIds.includes(cat.id)"
          class="h-4 w-4 accent-primary"
          @change="emit('toggle', cat.id)"
        >
        <span :class="selectedIds.includes(cat.id) ? 'font-bold text-primary' : 'text-foreground'">
          {{ cat.name }}
        </span>
      </label>
    </div>
  </div>
</template>
