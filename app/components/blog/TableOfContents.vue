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
    class="my-8 rounded-2xl border border-border bg-surface-subtle/60 p-5 sm:p-6"
  >
    <div class="mb-4 flex items-center gap-2 text-base font-bold text-primary sm:text-lg">
      <List class="h-5 w-5 text-accent" />
      <span>فهرست مطالب</span>
    </div>
    <ul class="space-y-2.5 pr-1">
      <li
        v-for="item in items"
        :key="item.id"
        :class="item.level === 3 ? 'mr-5 text-sm' : 'text-sm font-bold sm:text-base'"
      >
        <a
          :href="`#${item.id}`"
          class="flex items-center gap-2 text-muted-foreground transition-colors hover:text-primary"
        >
          <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          <span>{{ item.text }}</span>
        </a>
      </li>
    </ul>
  </nav>
</template>
