<script setup lang="ts">
import { List } from 'lucide-vue-next';
import type { TocItem } from '~/core/htmlProcessor';

defineProps<{
  items: readonly TocItem[];
}>();
</script>

<template>
  <nav
    v-if="items.length > 0"
    aria-label="فهرست مطالب مقاله"
    class="my-8 border-r-2 border-accent bg-surface-subtle/70 py-4 pr-5 pl-4"
  >
    <div class="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-muted-foreground">
      <List class="h-4 w-4 text-accent" />
      <span>فهرست عناوین این نوشتار</span>
    </div>
    <ul class="space-y-2">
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
