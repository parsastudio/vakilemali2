<script setup lang="ts">
import { useIntersectionObserver } from '@vueuse/core';
import { ChevronDown, List } from 'lucide-vue-next';
import type { TocItem } from '~/core/htmlProcessor';

const props = withDefaults(
  defineProps<{
    items: readonly TocItem[];
    variant?: 'inline' | 'sidebar';
  }>(),
  {
    variant: 'inline',
  },
);

const isMobileExpanded = ref(false);
const activeId = ref<string>('');
const headingTargets = ref<HTMLElement[]>([]);

function refreshHeadingTargets(): void {
  if (props.variant !== 'sidebar' || props.items.length === 0 || !import.meta.client) {
    headingTargets.value = [];
    return;
  }

  activeId.value = props.items[0]?.id ?? '';
  headingTargets.value = props.items
    .map((item) => document.getElementById(item.id))
    .filter((el): el is HTMLElement => el !== null);
}

useIntersectionObserver(
  headingTargets,
  (entries) => {
    const visible = entries.find((entry) => entry.isIntersecting);
    if (visible?.target.id) {
      activeId.value = visible.target.id;
    }
  },
  {
    rootMargin: '-96px 0px -65% 0px',
    threshold: 0,
  },
);

watch(
  () => [props.items, props.variant] as const,
  () => {
    if (import.meta.client) {
      refreshHeadingTargets();
    }
  },
  { flush: 'post' },
);

onMounted(() => {
  refreshHeadingTargets();
});
</script>

<template>
  <nav
    v-if="items.length > 0 && variant === 'sidebar'"
    aria-label="فهرست مطالب مقاله"
    class="flex min-h-0 flex-col rounded-2xl border border-border bg-surface p-4 shadow-card"
  >
    <div class="mb-2.5 flex shrink-0 items-center gap-2 border-b border-border pb-2.5 text-xs font-bold text-primary">
      <List class="h-4 w-4 text-accent" />
      <span>در این مقاله می‌خوانید ({{ toPersianDigits(items.length) }})</span>
    </div>

    <ul class="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain pl-1">
      <li
        v-for="item in items"
        :key="item.id"
        :class="item.level === 3 ? 'mr-3 text-xs' : 'text-[13px] font-medium'"
      >
        <a
          :href="`#${item.id}`"
          class="block border-r-2 py-0.5 pr-2.5 leading-6 transition-colors"
          :class="
            activeId === item.id
              ? 'border-accent font-bold text-primary'
              : 'border-transparent text-muted-foreground hover:border-border hover:text-primary'
          "
        >
          {{ item.text }}
        </a>
      </li>
    </ul>
  </nav>

  <nav
    v-else-if="items.length > 0"
    aria-label="فهرست مطالب مقاله"
    class="my-7 rounded-xl border border-border border-r-2 border-r-accent bg-surface-subtle/70 p-4 sm:px-5"
  >
    <button
      type="button"
      class="flex w-full items-center justify-between text-xs font-bold tracking-wide text-primary"
      :aria-expanded="isMobileExpanded"
      @click="isMobileExpanded = !isMobileExpanded"
    >
      <span class="flex items-center gap-2">
        <List class="h-4 w-4 text-accent" />
        <span>فهرست عناوین این نوشتار ({{ toPersianDigits(items.length) }})</span>
      </span>
      <ChevronDown
        class="h-4 w-4 text-muted-foreground transition-transform"
        :class="isMobileExpanded ? 'rotate-180' : ''"
      />
    </button>

    <ul
      v-show="isMobileExpanded"
      class="mt-3 space-y-2 border-t border-border/70 pt-3"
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
