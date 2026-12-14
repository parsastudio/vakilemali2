<script setup lang="ts">
import { ChevronDown, List } from 'lucide-vue-next';
import type { TocItem } from '~/core/htmlProcessor';

defineProps<{
  items: readonly TocItem[];
}>();

const isMobileExpanded = ref(false);
</script>

<template>
  <nav
    v-if="items.length > 0"
    aria-label="فهرست مطالب مقاله"
    class="my-8 rounded-xl border border-border border-r-2 border-r-accent bg-surface-subtle/70 p-4 sm:px-5"
  >
    <button
      type="button"
      class="flex w-full items-center justify-between text-xs font-bold tracking-wide text-primary md:pointer-events-none"
      :aria-expanded="isMobileExpanded"
      @click="isMobileExpanded = !isMobileExpanded"
    >
      <span class="flex items-center gap-2">
        <List class="h-4 w-4 text-accent" />
        <span>فهرست عناوین این نوشتار ({{ toPersianDigits(items.length) }})</span>
      </span>
      <ChevronDown
        class="h-4 w-4 text-muted-foreground transition-transform md:hidden"
        :class="isMobileExpanded ? 'rotate-180' : ''"
      />
    </button>

    <ul
      class="mt-3 space-y-2 border-t border-border/70 pt-3"
      :class="isMobileExpanded ? 'block' : 'hidden md:block'"
    >
      <li
        v-for="item in items"
        :key="item.id"
        :class="item.level === 3 ? 'mr-4 text-xs' : 'text-sm font-medium'"
      >
        <a
          :href="`#${item.id}`"
          class="block text-foreground/85 transition-colors hover:text-primary"
        >
          {{ item.text }}
        </a>
      </li>
    </ul>
  </nav>
</template>
